import React from 'react'
import { Link } from 'react-router-dom'
import useForm from '../../hooks/useForm'
import useRequest from '../../hooks/useRequest'
import { forgotPassword } from '../../services/authService'
import TextField from '../../Components/Form/TextField'
import Button from '../../Components/Form/Button'
import Alert from '../../Components/Alert/Alert'
import AuthLayout from '../../Components/AuthLayout/AuthLayout'

/*
Pantalla para solicitar el restablecimiento de contraseña.
El usuario ingresa su email y se consulta al endpoint
POST /api/auth/forgot-password del backend. Si la cuenta existe,
el backend le envia un mail con un token para restablecer la contraseña.
*/
function ForgotPasswordScreen() {
  const initial_state = { email: '' }
  const { formState, handleChangeInput } = useForm(initial_state)
  const { loading, response, error, sendRequest } = useRequest()

  async function handleSubmit(event) {
    event.preventDefault()
    sendRequest(
      () => forgotPassword(formState.email)
    )
    console.log('Usuario solicita restablecer contraseña', formState)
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
      title="Restablecé tu contraseña"
      subtitle="Escribí el correo electrónico de tu cuenta y te enviaremos un link para crear una contraseña nueva."
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        <TextField
          label="Correo electrónico"
          name="email"
          id="email"
          type="email"
          value={formState.email}
          onChange={handleChangeInput}
        />
        <Button type="submit" loading={loading}>
          Enviar correo
        </Button>
      </form>

      <p className="auth-hint">
        ¿Ya la recordaste?{' '}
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
          message="Si tu cuenta existe, te enviamos un correo con los pasos para restablecer tu contraseña. Revisá tu casilla."
        />
      )}
    </AuthLayout>
  )
}

export default ForgotPasswordScreen
