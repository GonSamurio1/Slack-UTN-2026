# UTN Slack — Frontend

Interfaz web del clon simplificado de **Slack**: registro y login con verificación por mail, espacios de trabajo, canales y mensajes. Construida con **React 19 + Vite** y **React Router**.

- Repositorio: [Slack-UTN-2026](https://github.com/GonSamurio1/Slack-UTN-2026)
- Consume la API del backend (ver [`../BackEnd/README.md`](../BackEnd/README.md)).

---

## Stack

| Tecnología | Uso |
|---|---|
| React 19 | Librería de UI (componentes funcionales + hooks) |
| Vite 8 | Bundler y dev server |
| React Router 7 (`react-router-dom`) | Ruteo de la SPA y rutas protegidas |
| CSS plano por componente | Estilos, con layout responsive |
| `fetch` nativo | Consumo de la API |
| Vercel | Despliegue estático |

---

## Requisitos

- Node.js 20 o superior (probado con Node 24).
- El backend corriendo (local en `http://localhost:8080` o desplegado).

---

## Instalación

```bash
cd FrontEnd
npm install
# crear el archivo .env (ver abajo)
npm run dev
```

La app queda en `http://localhost:5173`.

---

## Variables de entorno

| Variable | Obligatoria | Descripción |
|---|---|---|
| `VITE_APP_URL_BACKEND` | Sí | URL base del backend, sin barra final. Se usa en todos los servicios (`src/services/*.js`). |

Ejemplo de `.env`:

```env
VITE_APP_URL_BACKEND=http://localhost:8080
```

> Vite solo expone al cliente las variables que empiezan con `VITE_`. En Vercel hay que configurar la misma variable apuntando a la URL pública del backend y volver a desplegar.

---

## Scripts

| Comando | Descripción |
|---|---|
| `npm run dev` | Dev server con HMR en `http://localhost:5173`. |
| `npm run build` | Build de producción en `dist/`. |
| `npm run preview` | Sirve el build de producción localmente. |

---

## Estructura

```
FrontEnd/
├── src/
│   ├── main.jsx              # Punto de entrada: BrowserRouter + App
│   ├── App.jsx               # Definición de todas las rutas
│   ├── globals.css           # Estilos globales y variables de color
│   ├── Screens/              # Una carpeta por pantalla (componente + CSS)
│   ├── Components/           # Piezas reutilizables (Form, Alert, Listas, Botones...)
│   │   └── AuthLayout/       # Layout común de acceso y formularios (logo + título)
│   ├── Contexts/             # WorkspaceContext y ChannelContext
│   ├── hooks/                # useRequest, useForm, useWorkspaceList
│   ├── services/             # Llamadas a la API (auth, workspace, channel)
│   ├── Middlewares/          # AuthMiddleware (protección de rutas)
│   ├── assets/               # Imágenes (isotipo de Slack)
│   └── utils/                # currentUser (lectura del JWT)
├── public/                   # Archivos estáticos (incluye el logo que usan los mails)
├── vercel.json               # Rewrites para SPA en Vercel
└── package.json
```

---

## Rutas y pantallas

### Públicas

| Ruta | Pantalla | Descripción |
|---|---|---|
| `/login` | `LoginScreen` | Login. Guarda el `authToken` en `localStorage` y respeta `?redirect=`. |
| `/register` | `RegisterScreen` | Registro con nombre, email y contraseña. Dispara el mail de verificación. |
| `/verify-email` | `VerifyEmailScreen` | Verifica la cuenta con `?verification_token=` del mail. |
| `/resend-email-verification` | `ResendEmailVerificationScreen` | Reenvía el mail de verificación. |
| `/forgot-password` | `ForgotPasswordScreen` | Solicita el mail de restablecimiento. |
| `/reset-password` | `ResetPasswordScreen` | Define la nueva contraseña con `?reset_token=`. |

### Protegidas (requieren `auth_token`)

| Ruta | Pantalla | Descripción |
|---|---|---|
| `/` | `HomeScreen` | Lista de espacios de trabajo del usuario, con contador de miembros y avatares. |
| `/workspace/new` | `CreateWorkspaceScreen` | Crea un workspace. El creador queda como `owner`. |
| `/workspace/:workspace_id` | `WorkspaceScreen` | Header del workspace + sidebar (canales y miembros) + invitaciones por mail (solo owner/admin). |
| `/workspace/:workspace_id/edit` | `EditWorkspaceScreen` | Edita nombre y descripción (owner/admin). |
| `/workspace/:workspace_id/channel/new` | `CreateChannelScreen` | Crea un canal dentro del workspace. |
| `/workspace/:workspace_id/channel/:channel_id` | `ChannelScreen` | Vista de canal: historial de mensajes, envío, edición y borrado de mensajes. Owner/admin pueden editar o eliminar el canal desde el header. |
| `/accept-invite` | `AcceptInviteScreen` | Acepta una invitación por mail (`?workspace_id=&invitation_token=`). |

Las rutas protegidas están agrupadas bajo `<Route element={<AuthMiddleware />}>` en `src/App.jsx`.

---

## Autenticación en el front

- El backend devuelve el JWT en `data.authToken`. El login lo guarda en `localStorage` con la clave **`auth_token`**.
- `AuthMiddleware` lee esa clave: si existe renderiza `<Outlet />`; si no, redirige a `/login` guardando el destino en `?redirect=`.
- Ese `?redirect=` es lo que permite que un link de invitación (`/accept-invite?workspace_id=...&invitation_token=...`) sobreviva al login y se retome después.
- `LogoutButton` elimina la clave y navega a `/login`.
- `src/utils/currentUser.js` decodifica el payload del JWT (sin verificar la firma, eso lo hace el backend) para saber qué mensajes son propios.

---

## Patrones del proyecto

**`useRequest`** — maneja `loading`, `response` y `error` de una llamada asíncrona:

```jsx
const { loading, response, error, sendRequest } = useRequest()
useEffect(() => { sendRequest(() => getWorkspaceById(id)) }, [id])
```

**`useForm`** — estado controlado de formularios con `handleChangeInput`:

```jsx
const { formState, handleChangeInput } = useForm({ email: '', password: '' })
```

**Servicios** — una función por endpoint, con `fetch` y `VITE_APP_URL_BACKEND`. Lanzan `Error(response_body.message)` cuando `ok` es `false`, así el mensaje del backend llega directo al `<Alert>`.

**Contextos** — `WorkspaceContext` expone `useWorkspace`, `useChannelsList` y `useMemberList`; `ChannelContext` expone `useChannel` y `useChannelMessages`. Un solo provider por pantalla, varias vistas de los mismos datos.

---

## Sistema visual

Las pantallas de acceso y formularios (`login`, `register`, verificación, recuperación de contraseña, crear/editar workspace y crear canal) comparten `Components/AuthLayout`:

- Fondo blanco y columna centrada (hasta 560px para el título y 400px para el formulario).
- Logo de Slack (isotipo + wordmark) arriba del título, usando `src/assets/slack-logo.png`.
- Título grande, bajada en gris y un texto propio por pantalla.
- Inputs con borde redondeado y foco con anillo en el color principal.
- Botón violeta de ancho completo.
- Parábolas moradas decorativas arriba y abajo, como fondo y con espacio reservado: nunca tapan el logo ni los textos.
- El Home (`/`) usa el mismo isotipo para el logo de bienvenida, entre "Espacios de trabajo" y "Bienvenido a Slack"; las imágenes de los espacios de trabajo se mantienen como antes.

Las pantallas de workspace, canal y el listado de espacios de trabajo mantienen su diseño anterior.

---

## Responsive

- Layout de dos columnas en desktop y una sola columna en mobile (`< 768px`).
- Header del workspace en dos filas en mobile, con etiquetas cortas ("Editar", "Eliminar", "Salir") y botones de al menos 40px de alto.
- Shells con `100dvh` y scroll interno, para que el header y el botón de logout queden siempre visibles.
- Verificado sin scroll horizontal en 360×640 y 390×844.

---

## Despliegue (Vercel)

El proyecto se despliega como sitio estático; `vercel.json` reescribe todas las rutas a `index.html` para que el ruteo de la SPA funcione al recargar.

- URL de producción: https://slack-utn-2026-sage.vercel.app/
- Variable a configurar en Vercel: `VITE_APP_URL_BACKEND=https://slackutn2026.vercel.app` (sin barra final).
