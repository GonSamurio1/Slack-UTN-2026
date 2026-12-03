import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import useRequest from '../../hooks/useRequest'
import { acceptWorkspaceInvite, getWorkspaceInvitation } from '../../services/workspaceService'
import Button from '../../Components/Form/Button'
import Alert from '../../Components/Alert/Alert'
import AuthLayout from '../../Components/AuthLayout/AuthLayout'
import './AcceptInviteScreen.css'

/*
Pantalla a la que llega la persona invitada al hacer clic en el link del mail:
/accept-invite?workspace_id=...&invitation_token=...

Flujo:
  1. Al montar pide la vista previa (GET .../members/invitation) para mostrar
     quien la invito, a que workspace y con que rol.
  2. La persona decide: "Aceptar invitacion" o "Ahora no".
  3. Al aceptar (POST .../members/accept-invite) se crea la membresia.

La ruta vive dentro de AuthMiddleware: para aceptar hay que estar logueado
con el email invitado (el backend lo valida y responde 403 si no coincide).
*/
function AcceptInviteScreen() {
  const [searchParams] = useSearchParams()
  const workspace_id = searchParams.get('workspace_id')
  const invitation_token = searchParams.get('invitation_token')

  const navigate = useNavigate()

  const preview = useRequest()
  const accept = useRequest()

  const [invitation, set_invitation] = useState(null)

  const faltanDatos = !workspace_id || !invitation_token

  useEffect(
    () => {
      if (!faltanDatos) {
        preview.sendRequest(() => getWorkspaceInvitation(workspace_id, invitation_token))
      }
    },
    //Se ejecuta una sola vez al entrar a la pantalla
    []
  )

  useEffect(
    () => {
      if (preview.response && preview.response.data) {
        set_invitation(preview.response.data)
      }
    },
    [preview.response]
  )

  /*
    Mejora los mensajes del servidor: si el fallo es de red, mostramos un
    mensaje amigable en lugar del texto crudo.
  */
  function getErrorMessage(rawError) {
    if (!rawError) return null
    const networkErrors = ['failed to fetch', 'networkerror', 'load failed']
    const isNetworkError = networkErrors.some(
      (pattern) => rawError.toLowerCase().includes(pattern)
    )
    return isNetworkError
      ? 'No se pudo conectar con el servidor. Intenta de nuevo.'
      : rawError
  }

  const previewError = getErrorMessage(preview.error) || (faltanDatos ? 'El link de la invitacion esta incompleto.' : null)
  const acceptError = getErrorMessage(accept.error)

  const aceptada = accept.response && accept.response.data
  const yaEraMiembro = aceptada && aceptada.already_member

  const roleLabel = invitation && invitation.rol === 'admin' ? 'administrador' : 'miembro'

  const fechaVencimiento = invitation && invitation.expires_at
    ? new Date(invitation.expires_at).toLocaleDateString('es-AR')
    : null

  function handleAceptar() {
    accept.sendRequest(() => acceptWorkspaceInvite(workspace_id, invitation_token))
  }

  function irAlWorkspace() {
    navigate('/workspace/' + workspace_id)
  }

  /*
    El titulo cambia segun el estado de la invitacion (cargando, error,
    aceptada o pendiente). El resto del contenido se arma abajo.
  */
  let title = 'Te invitaron a un espacio de trabajo'
  let subtitle = null

  if (previewError) {
    title = 'Invitación no disponible'
  } else if (aceptada) {
    title = yaEraMiembro ? 'Ya sos parte' : '¡Invitación aceptada!'
  } else if (!invitation) {
    title = 'Invitación'
    subtitle = 'Estamos cargando la invitación, aguardá un momento...'
  }

  return (
    <AuthLayout title={title} subtitle={subtitle}>
      {previewError ? (
        <>
          <Alert type="error" message={previewError} />
          <Button type="button" onClick={() => navigate('/')}>
            Volver al inicio
          </Button>
        </>
      ) : aceptada ? (
        <>
          <Alert type="success" message={accept.response.message} />
          <Button type="button" onClick={irAlWorkspace}>
            Ir al workspace
          </Button>
        </>
      ) : !invitation ? (
        <span className="auth-loader" />
      ) : (
        <>
          <p className="accept-invite__text">
            <strong>{invitation.invited_by.name}</strong> te invitó a unirte a{' '}
            <strong>{invitation.workspace.name}</strong> como{' '}
            <strong>{roleLabel}</strong>.
          </p>

          <p className="accept-invite__meta">
            Invitación enviada a {invitation.invited_email}
            {fechaVencimiento ? ` · Vence el ${fechaVencimiento}` : ''}
          </p>

          {invitation.already_member && (
            <Alert type="info" message="Ya perteneces a este espacio de trabajo." />
          )}

          {acceptError && !accept.loading && (
            <Alert type="error" message={acceptError} />
          )}

          <div className="accept-invite__actions">
            <Button
              type="button"
              loading={accept.loading}
              onClick={invitation.already_member ? irAlWorkspace : handleAceptar}
            >
              {invitation.already_member ? 'Ir al workspace' : 'Aceptar invitación'}
            </Button>
            <button
              type="button"
              className="accept-invite__decline"
              onClick={() => navigate('/')}
              disabled={accept.loading}
            >
              Ahora no
            </button>
          </div>
        </>
      )}
    </AuthLayout>
  )
}

export default AcceptInviteScreen
