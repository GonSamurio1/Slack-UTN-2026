import React from 'react'
import { Link } from 'react-router-dom'
import useForm from '../../hooks/useForm'
import useRequest from '../../hooks/useRequest'
import { register } from '../../services/authService'
import TextField from '../../Components/Form/TextField'
import Button from '../../Components/Form/Button'
import Alert from '../../Components/Alert/Alert'
import AuthLayout from '../../Components/AuthLayout/AuthLayout'

function RegisterScreen() {
  const initial_state = { name: '', email: '', password: '' }
  const { formState, handleChangeInput } = useForm(initial_state)
  const { loading, response, error, sendRequest } = useRequest()

  async function handleSubmit(event) {
    event.preventDefault()
    sendRequest(
      () => register(formState.name, formState.email, formState.password)
    )
    console.log('Usuario intenta registrarse', formState)
  }

  /*
    Mejora los mensajes del servidor: si el fallo es de red o el servidor
    no envio detalle, mostramos un mensaje amigable en lugar del texto crudo.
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

  const errorMessage = getErrorMessage(error)

  return (
    <AuthLayout
      title="Creá tu cuenta de Slack"
      subtitle="Te sugerimos que uses la dirección de correo electrónico que usás en el trabajo."
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        <TextField
          label="Nombre"
          name="name"
          id="name"
          type="text"
          value={formState.name}
          onChange={handleChangeInput}
        />
        <TextField
          label="Correo electrónico"
          name="email"
          id="email"
          type="email"
          value={formState.email}
          onChange={handleChangeInput}
        />
        <TextField
          label="Contraseña"
          name="password"
          id="password"
          type="password"
          value={formState.password}
          onChange={handleChangeInput}
        />
        <Button type="submit" loading={loading}>
          Registrarse
        </Button>
      </form>

      <p className="auth-hint">
        ¿Ya tenés una cuenta?{' '}
        <Link className="auth-link" to="/login">
          Iniciá sesión
        </Link>
      </p>

      {errorMessage && !loading && (
        <Alert type="error" message={errorMessage} />
      )}
      {response && !loading && (
        <Alert
          type="success"
          message="Registro exitoso. Revisá tu correo electrónico para verificar la cuenta."
        />
      )}
    </AuthLayout>
  )
}

export default RegisterScreen
