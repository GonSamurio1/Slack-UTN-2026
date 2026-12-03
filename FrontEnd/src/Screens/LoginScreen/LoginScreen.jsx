import React, { useEffect } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import useForm from '../../hooks/useForm'
import { login } from '../../services/authService'
import useRequest from '../../hooks/useRequest'
import TextField from '../../Components/Form/TextField'
import Button from '../../Components/Form/Button'
import Alert from '../../Components/Alert/Alert'
import AuthLayout from '../../Components/AuthLayout/AuthLayout'

function LoginScreen() {

  const initial_state = { email: '', password: '' }
  const { formState, handleChangeInput } = useForm(initial_state)
  const { loading, response, error, sendRequest } = useRequest()

  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  /*
    Destino al que volver despues del login. Lo usa AuthMiddleware cuando
    alguien entra a una ruta protegida sin sesion (por ejemplo, un link de
    invitacion). Solo aceptamos rutas internas: empezar con "/" y no con "//"
    para evitar open redirects.
  */
  const redirect = searchParams.get('redirect')
  const destino = redirect && redirect.startsWith('/') && !redirect.startsWith('//')
    ? redirect
    : '/'


  async function handleSubmit(event) {
    event.preventDefault()
    sendRequest(
      () => login(formState.email, formState.password)
    )
    console.log('Usuario intenta iniciar sesion', formState)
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

  /* Los efectos sirven para controlar la recarha/ejecucion de una funcion, cuando la response cambie/llegue:
    -voy a reidreccionar a /home
    -Guaradar en localstorage el auth_token (para poder seguir usandolo)

  */
  useEffect(
    () => {
      if (response && response.data) {
        //console.log('Respuesta del back:', response)
        localStorage.setItem('auth_token', response.data.authToken)
        navigate(destino)
      }
    },
    [response]
  )

  return (
    <AuthLayout
      title="Inicia sesión en Slack"
      subtitle="Te damos la bienvenida de nuevo. Ingresá con tu correo electrónico y tu contraseña."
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
        <TextField
          label="Contraseña"
          name="password"
          id="password"
          type="password"
          value={formState.password}
          onChange={handleChangeInput}
        />
        <Button type="submit" loading={loading}>
          Iniciar sesión
        </Button>
      </form>

      <div className="auth-hints">
        <p className="auth-hint">
          ¿No tenés una cuenta?{' '}
          <Link className="auth-link" to="/register">
            Registrate
          </Link>
        </p>
        <p className="auth-hint">
          ¿No recibiste el correo de verificación?{' '}
          <Link className="auth-link" to="/resend-email-verification">
            Reenviar
          </Link>
        </p>
        <p className="auth-hint">
          ¿Olvidaste tu contraseña?{' '}
          <Link className="auth-link" to="/forgot-password">
            Recuperala
          </Link>
        </p>
      </div>

      {errorMessage && !loading && (
        <Alert type="error" message={errorMessage} />
      )}
    </AuthLayout>
  )
}

export default LoginScreen
