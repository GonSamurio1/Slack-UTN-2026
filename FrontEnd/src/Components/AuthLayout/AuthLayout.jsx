import slackLogo from '../../assets/slack-logo.png'
import './AuthLayout.css'

/*
Layout compartido de las pantallas de acceso y formularios:
login, registro, verificacion, recuperacion de contraseña, alta/edicion de
workspace y alta de canal.

Sigue la referencia visual de Slack: fondo blanco, columna centrada con el
logo (isotipo + wordmark "slack"), titulo grande, subtitulo y formulario.

Props:
  - title: titulo principal de la pantalla
  - subtitle: bajada opcional debajo del titulo
  - children: formulario, avisos y enlaces de la pantalla
*/
export default function AuthLayout({ title, subtitle, children }) {
  return (
    <main className="auth-screen">
      <div className="auth-screen__content">
        <div className="auth-screen__brand" role="img" aria-label="Slack">
          <img className="auth-screen__brand-mark" src={slackLogo} alt="" />
          <span className="auth-screen__brand-name">slack</span>
        </div>

        {(title || subtitle) && (
          <header className="auth-screen__header">
            {title && <h1 className="auth-screen__title">{title}</h1>}
            {subtitle && <p className="auth-screen__subtitle">{subtitle}</p>}
          </header>
        )}

        <div className="auth-screen__body">{children}</div>
      </div>
    </main>
  )
}
