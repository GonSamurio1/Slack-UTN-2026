import slackLogo from "../../assets/slack-logo.png"
import "./Logo.css"

/*
  Isotipo de Slack: usa la imagen oficial del proyecto (con transparencia),
  la misma que aparece en las pantallas de acceso y en los mails.

  Props:
    - size: ancho/alto en px (opcional; por default usa clamp CSS fluido)
    - className: clases extra para posicionar el logo
*/
export default function Logo({ size, className = "" }) {
  const style = size ? { width: size, height: size } : undefined

  return (
    <img
      className={`logo-mark ${className}`.trim()}
      src={slackLogo}
      style={style}
      alt="Slack"
    />
  )
}
