import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ChannelProvider, useChannel, useChannelContext } from '../../Contexts/ChannelContext'
import MessageList from '../../Components/MessageList/MessageList'
import Alert from '../../Components/Alert/Alert'
import Button from '../../Components/Form/Button'
import useForm from '../../hooks/useForm'
import useRequest from '../../hooks/useRequest'
import { createChannelMessage, deleteChannel, updateChannel } from '../../services/channelService'
import { getWorkspaceMembers } from '../../services/workspaceService'
import { getAuthUserId } from '../../utils/currentUser'
import './ChannelScreen.css'

const DESCRIPTION_MAX_LENGTH = 200

/*
Pantalla del canal (/workspace/:workspace_id/channel/:channel_id).

Layout tipo chat (siguiendo el prototipo de referencias):
  - Header: volver al workspace, "# nombre-del-canal" y su descripcion (useChannel)
  - Lista de mensajes (MessageList, usa useChannelMessages)
  - Barra de envio: input + boton Enviar (POST messages, luego recarga la lista)

Los datos vienen del ChannelContext (montado por el provider de abajo),
que consulta ambas APIs cuando cambia el channel_id de la URL.
*/

/*
Barra de envio de mensajes.
Patron igual al LoginScreen: useRequest para la llamada y un useEffect
que reacciona a la respuesta exitosa (limpia el input y recarga los mensajes).
*/
function MessageForm() {

  const { workspace_id, channel_id, reloadChannelMessages } = useChannelContext()

  const [contenido, set_contenido] = useState('')
  const { loading, response, error, sendRequest } = useRequest()

  async function handleSubmit(event) {
    event.preventDefault()

    const value = contenido.trim()
    if (!value) return

    sendRequest(() => createChannelMessage(workspace_id, channel_id, value))
  }

  // Cuando el mensaje se envia bien: limpiar el input y recargar la lista
  useEffect(
    () => {
      if (response) {
        set_contenido('')
        reloadChannelMessages()
      }
    },
    [response]
  )

  return (
    <form className="message-form" onSubmit={handleSubmit}>
      {error && !loading && (
        <Alert type="error" message={error} />
      )}
      <div className="message-form__row">
        <input
          className="message-form__input"
          name="contenido"
          type="text"
          placeholder="Escribi un mensaje..."
          value={contenido}
          onChange={(event) => set_contenido(event.target.value)}
          maxLength={2000}
          disabled={loading}
          autoComplete="off"
        />
        <Button type="submit" loading={loading} disabled={!contenido.trim()}>
          Enviar
        </Button>
      </div>
    </form>
  )
}

/*
Formulario inline para editar nombre y descripcion del canal.
Se monta solo cuando el usuario tiene rol owner/admin y apreto "Editar canal".
Conecta con PUT /api/workspace/:workspace_id/channels/:channel_id y al
guardar avisa al padre para que cierre el formulario y recargue el canal.
*/
function EditChannelForm({ workspace_id, channel, onSaved, onCancel }) {

  const { formState, handleChangeInput } = useForm({
    name: channel.nombre || '',
    description: channel.descripcion || ''
  })

  const { loading, response, error, sendRequest } = useRequest()

  function handleSubmit(event) {
    event.preventDefault()
    sendRequest(
      () => updateChannel(workspace_id, channel._id, formState.name, formState.description)
    )
  }

  useEffect(
    () => {
      if (response && !loading) {
        onSaved()
      }
    },
    [response, loading]
  )

  return (
    <form className="channel-edit" onSubmit={handleSubmit}>
      <div className="channel-edit__fields">
        <label className="channel-edit__field">
          <span>Nombre</span>
          <input
            name="name"
            type="text"
            value={formState.name}
            onChange={handleChangeInput}
            disabled={loading}
            autoFocus
          />
        </label>
        <label className="channel-edit__field">
          <span>Descripcion (opcional)</span>
          <input
            name="description"
            type="text"
            value={formState.description}
            onChange={handleChangeInput}
            maxLength={DESCRIPTION_MAX_LENGTH}
            disabled={loading}
          />
        </label>
      </div>

      <div className="channel-edit__actions">
        <Button type="submit" loading={loading} disabled={!formState.name.trim()}>
          Guardar
        </Button>
        <button
          type="button"
          className="channel-edit__cancel"
          onClick={onCancel}
          disabled={loading}
        >
          Cancelar
        </button>
      </div>

      {error && !loading && (
        <Alert type="error" message={error} />
      )}
    </form>
  )
}

function ChannelScreenContent() {

  const {
    workspace_id,
    channel_id,
    channel_loading,
    channel_response,
    channel_error,
    reloadChannel
  } = useChannel()

  const navigate = useNavigate()

  const [edit_open, set_edit_open] = useState(false)
  const [delete_loading, set_delete_loading] = useState(false)
  const [delete_error, set_delete_error] = useState(null)

  /*
  Rol del usuario logueado en el workspace: se deduce de la lista de miembros
  (mismo criterio que WorkspaceScreen). Solo owner/admin pueden editar o
  eliminar el canal, igual que valida el backend.
  */
  const { response: members_response, sendRequest: sendMembersRequest } = useRequest()

  useEffect(
    () => {
      sendMembersRequest(() => getWorkspaceMembers(workspace_id))
    },
    [workspace_id]
  )

  const current_user_id = getAuthUserId()
  const my_membership = members_response?.data?.listMembers?.find(
    (member) => member.id_usuario?._id === current_user_id
  )
  const can_edit = my_membership?.rol === 'owner' || my_membership?.rol === 'admin'

  if (channel_loading) {
    return (
      <div className="channel-screen channel-screen--loading">
        <span className="channel-screen__loader" />
        <p>Cargando canal...</p>
      </div>
    )
  }

  if (channel_error) {
    return (
      <div className="channel-screen channel-screen--error">
        <Alert type="error" message={`Error : ${channel_error}`} />
        <div className="channel-screen__error-actions">
          <button className="channel-screen__retry" onClick={reloadChannel}>Recargar</button>
          <Link className="channel-screen__back" to={`/workspace/${workspace_id}`}>Volver al workspace</Link>
        </div>
      </div>
    )
  }

  if (!channel_response) {
    return (
      <div className="channel-screen channel-screen--error">
        <Alert type="error" message="Error : Ocurrio un problema al obtener el canal" />
        <div className="channel-screen__error-actions">
          <button className="channel-screen__retry" onClick={reloadChannel}>Recargar</button>
          <Link className="channel-screen__back" to={`/workspace/${workspace_id}`}>Volver al workspace</Link>
        </div>
      </div>
    )
  }

  const channel = channel_response.data.channel

  async function handleDelete() {
    const confirmado = window.confirm(
      `Eliminar "#${channel.nombre}"?\n\nSe van a borrar tambien sus mensajes. Esta accion no se puede deshacer.`
    )

    if (!confirmado) return

    try {
      set_delete_loading(true)
      set_delete_error(null)
      await deleteChannel(workspace_id, channel_id)
      navigate(`/workspace/${workspace_id}`)
    } catch (error) {
      set_delete_error(error.message)
    } finally {
      set_delete_loading(false)
    }
  }

  return (
    <div className="channel-screen">
      {/* Header: nombre y descripcion del canal + acciones de owner/admin */}
      <header className="channel-screen__header">
        <Link className="channel-screen__back" to={`/workspace/${workspace_id}`}>
          <span className="channel-screen__back-arrow" aria-hidden="true">←</span>
          Workspace
        </Link>
        <div className="channel-screen__header-info">
          <h1 className="channel-screen__name">
            <span className="channel-screen__hash" aria-hidden="true">#</span>
            {channel.nombre}
          </h1>
          {channel.descripcion && (
            <p className="channel-screen__description">{channel.descripcion}</p>
          )}
        </div>

        {can_edit && (
          <div className="channel-screen__header-actions">
            <button
              type="button"
              className="channel-screen__edit"
              onClick={() => set_edit_open((abierto) => !abierto)}
              aria-expanded={edit_open}
            >
              {/* Etiqueta completa en desktop y corta en mobile */}
              <span className="channel-screen__action-label">Editar canal</span>
              <span className="channel-screen__action-label--short" aria-hidden="true">Editar</span>
            </button>
            <button
              type="button"
              className="channel-screen__delete"
              onClick={handleDelete}
              disabled={delete_loading}
              aria-label={delete_loading ? 'Eliminando canal' : 'Eliminar canal'}
            >
              {delete_loading ? 'Eliminando...' : (
                <>
                  <span className="channel-screen__action-label">Eliminar canal</span>
                  <span className="channel-screen__action-label--short" aria-hidden="true">Eliminar</span>
                </>
              )}
            </button>
          </div>
        )}
      </header>

      {/* Formulario inline de edicion (solo owner/admin) */}
      {edit_open && can_edit && (
        <EditChannelForm
          workspace_id={workspace_id}
          channel={channel}
          onSaved={() => {
            set_edit_open(false)
            reloadChannel()
          }}
          onCancel={() => set_edit_open(false)}
        />
      )}

      {delete_error && !delete_loading && (
        <div className="channel-screen__action-error">
          <Alert type="error" message={`Error : ${delete_error}`} />
        </div>
      )}

      {/* Lista de mensajes (scrolleable) */}
      <div className="channel-screen__messages">
        <MessageList />
      </div>

      {/* Barra de envio */}
      <MessageForm />
    </div>
  )
}

export default function ChannelScreen() {
  return (
    <ChannelProvider>
      <ChannelScreenContent />
    </ChannelProvider>
  )
}
