import React from 'react'
import { Link } from 'react-router-dom'
import useForm from '../../hooks/useForm'
import useRequest from '../../hooks/useRequest'
import { resendEmailVerification } from '../../services/authService'
import TextField from '../../Components/Form/TextField'
import Button from '../../Components/Form/Button'
import Alert from '../../Components/Alert/Alert'
import AuthLayout from '../../Components/AuthLayout/AuthLayout'

/*
Pantalla para reenviar el mail de verificacion de cuenta.
El usuario ingresa su email y se consulta al endpoint
POST /api/auth/resend-verification-email del backend.
*/
function ResendEmailVerificationScreen() {
  const initial_state = { email: '' }
  const { formState, handleChangeInput } = useForm(initial_state)
  const { loading, response, error, sendRequest } = useRequest()

  async function handleSubmit(event) {
    event.preventDefault()
    sendRequest(
      () => resendEmailVerification(formState.email)
    )
    console.log('Usuario solicita reenvio de verificacion', formState)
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
      title="Reenviá el correo de verificación"
      subtitle="Escribí tu correo electrónico y te enviamos el link para activar tu cuenta."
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
          Reenviar correo
        </Button>
      </form>

      <p className="auth-hint">
        ¿Ya verificaste tu cuenta?{' '}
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
          message="Correo de verificación enviado. Revisá tu casilla para activar la cuenta."
        />
      )}
    </AuthLayout>
  )
}

export default ResendEmailVerificationScreen
