# UTN Slack — Backend

API REST del clon simplificado de **Slack**: espacios de trabajo con miembros y roles, canales y mensajes. Construida con **Node.js + Express 5** y **MongoDB (Mongoose)**.

- Repositorio: [Slack-UTN-2026](https://github.com/GonSamurio1/Slack-UTN-2026)
- Documentación interactiva: `/api/docs` (Swagger UI) y `/api/docs.json` (spec OpenAPI)

---

## Stack

| Tecnología | Uso |
|---|---|
| Node.js + Express 5 | Servidor HTTP y enrutado |
| Mongoose 9 | ODM para MongoDB |
| jsonwebtoken (JWT) | Autenticación sin estado (tokens de 7 días) |
| bcrypt | Hash de contraseñas |
| Nodemailer | Verificación de cuenta, reset de contraseña e invitaciones |
| cors + express.json | Middlewares globales |
| swagger-jsdoc + swagger-ui-express | Documentación OpenAPI 3.0 |
| Vercel | Despliegue serverless |

---

## Requisitos

- Node.js 20 o superior (probado con Node 24).
- Una base de datos MongoDB (Atlas o local).
- Una cuenta de Gmail con **contraseña de aplicación** para el envío de mails.

---

## Instalación

```bash
cd BackEnd
npm install
# crear el archivo .env con las variables de la sección siguiente
npm run dev
```

El servidor queda escuchando en `http://localhost:8080` (o el `PORT` configurado).

---

## Variables de entorno

| Variable | Obligatoria | Descripción |
|---|---|---|
| `MONGO_DB_URI` | Sí | Cadena de conexión de MongoDB (Atlas o local). |
| `MONGO_DB_NAME` | Sí | Nombre de la base de datos. |
| `PORT` | No | Puerto del servidor local. Por defecto `3000`; el proyecto usa `8080`. |
| `JWT_SECRET_KEY` | Sí | Secreto con el que se firman los tokens de sesión, verificación, reset e invitación. |
| `GMAIL_USER` | Sí | Casilla desde la que se envían los mails. |
| `GMAIL_PASSWORD` | Sí | Contraseña de aplicación de Gmail. |
| `URL_BACKEND` | Sí | URL pública del backend. Se usa en la spec de Swagger. |
| `URL_FRONTEND` | Sí | URL del frontend. Se usa para armar los links de verificación, reset e invitación. |

> `LOGGER_PRIVATE_KEY` figura en la configuración pero **no se usa actualmente**.

Ejemplo de `.env`:

```env
MONGO_DB_URI=mongodb+srv://usuario:password@cluster0.xxxxx.mongodb.net
MONGO_DB_NAME=Prueba
PORT=8080
JWT_SECRET_KEY=cambiar-por-un-secreto-largo
GMAIL_USER=tu-cuenta@gmail.com
GMAIL_PASSWORD=abcd efgh ijkl mnop
URL_BACKEND=http://localhost:8080
URL_FRONTEND=http://localhost:5173
```

---

## Scripts

| Comando | Descripción |
|---|---|
| `npm start` | Inicia el servidor con Node. |
| `npm run dev` | Inicia el servidor con recarga automática (`node --watch`). |

---

## Estructura

```
BackEnd/
├── src/
│   ├── main.js                  # Punto de entrada: middlewares globales, routers y Swagger
│   ├── config/                  # MongoDB, mailer y variables de entorno
│   ├── models/                  # Schemas de Mongoose (User, Workspace, Member, Channel, ...)
│   ├── repositories/            # Acceso a datos (consultas Mongo)
│   ├── services/                # Lógica de negocio (auth, canales, mensajes)
│   ├── controllers/             # Capa HTTP: validan el request y arman la respuesta
│   ├── middlewares/             # auth JWT, membresía/roles y manejo central de errores
│   ├── routes/                  # Rutas por dominio + bloques @openapi
│   ├── docs/                    # Configuración de OpenAPI y esquemas reutilizables
│   └── utils/                   # ServerError, bcrypt y plantillas de email
├── vercel.json                  # Configuración de despliegue serverless
└── package.json
```

---

## Arquitectura

El backend sigue una arquitectura en capas:

```
routes → middlewares → controllers → services / repositories → models
```

- **routes:** definen el path, el método y los middlewares de cada endpoint.
- **middlewares:** `authMiddleware` valida el JWT; `workspaceMiddleware(roles)` valida que el workspace exista, que el usuario sea miembro y, si se indican roles, que tenga permiso.
- **controllers:** leen `req`, delegan la lógica y arman la respuesta.
- **services / repositories:** validaciones de negocio y acceso a datos.
- **models:** schemas de Mongoose.

**Convención de respuesta:** todos los endpoints devuelven JSON con `ok`, `status`, `message` y, cuando aplica, `data`.

```json
{
  "ok": true,
  "status": 200,
  "message": "Lista de espacios de trabajo del usuario obtenida con éxito",
  "data": { "workspaces": [] }
}
```

### Middlewares

Middlewares globales (definidos en `src/main.js`, se aplican a todos los endpoints):

| Middleware | Función |
|---|---|
| `cors()` | Habilita CORS para cualquier origen. |
| `express.json()` | Parsea el body JSON. |
| Conexión a MongoDB | Garantiza la conexión antes de resolver el endpoint; si falla responde `503`. |
| `errorHandlerMiddleware` | Captura los errores de todos los endpoints y responde `{ ok: false, status, message }` con el código correspondiente (`500` si es inesperado). |

Middlewares de ruta:

| Middleware | Alcance | Función |
|---|---|---|
| `authMiddleware` | `/api/workspace` | Lee `Authorization: Bearer <token>`, verifica la firma JWT y expone `req.user` con `{ id, name, email }`. Header ausente/malformado → `400`; token inválido o expirado → `401`. |
| `workspaceMiddleware(roles)` | Endpoints con `:workspace_id` | Valida que el workspace exista (`404`), que el usuario sea miembro (`403`) y, si se pasan roles, que su rol esté permitido (`403`). Expone `req.workspace` y `req.membership`. |

---

## Autenticación y roles

- El login devuelve un **JWT** en `data.authToken`, que vence a los **7 días**.
- Los endpoints protegidos esperan el header `Authorization: Bearer <authToken>`.
- Dentro de un workspace existen tres roles:
  - **`owner`**: creador del workspace. Único que puede eliminarlo.
  - **`admin`**: puede editar el workspace, gestionar canales y administrar miembros con rol `user`.
  - **`user`**: puede ver el workspace, sus canales y enviar mensajes.

---

## Endpoints

### Autenticación — `/api/auth` (públicos)

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| `POST` | `/api/auth/register` | Público | Registra un usuario, hashea la contraseña y envía el mail de verificación. Responde `201`. |
| `POST` | `/api/auth/login` | Público | Verifica credenciales y devuelve el JWT en `data.authToken`. |
| `GET` | `/api/auth/verify-email` | Público | Verifica la cuenta con `verification_token` (querystring). |
| `POST` | `/api/auth/resend-verification-email` | Público | Reenvía el mail de verificación a una cuenta no verificada. |
| `POST` | `/api/auth/forgot-password` | Público | Envía el mail de restablecimiento con `reset_token`. |
| `POST` | `/api/auth/reset-password` | Público | Restablece la contraseña con el `reset_token` recibido. |

### Espacios de trabajo — `/api/workspace` (requieren JWT)

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| `POST` | `/api/workspace` | Autenticado | Crea el workspace y la membresía del creador con rol `owner`. `201`. |
| `GET` | `/api/workspace` | Autenticado | Lista los workspaces del usuario con `member_count` y hasta 5 `members` para los avatares. |
| `GET` | `/api/workspace/:workspace_id` | Miembro | Detalle del workspace. |
| `PUT` | `/api/workspace/:workspace_id` | `owner` / `admin` | Actualiza nombre y/o descripción. |
| `DELETE` | `/api/workspace/:workspace_id` | `owner` | Elimina el workspace en cascada (membresías, canales y mensajes). |
| `GET` | `/api/workspace/:workspace_id/members` | Miembro | Lista las membresías con los datos del usuario (`listMembers`). |
| `PUT` | `/api/workspace/:workspace_id/members/:member_id` | `owner` / `admin` | Cambia el rol (`admin` o `user`) respetando la jerarquía. |
| `DELETE` | `/api/workspace/:workspace_id/members/:member_id` | `owner` / `admin` | Expulsa un miembro respetando la jerarquía. |
| `POST` | `/api/workspace/:workspace_id/members/invite` | `owner` / `admin` | Envía una invitación por mail. **No crea la membresía.** |
| `GET` | `/api/workspace/:workspace_id/members/invitation` | Email invitado | Vista previa de la invitación (`invitation_token` por querystring). |
| `POST` | `/api/workspace/:workspace_id/members/accept-invite` | Email invitado | Acepta la invitación y crea la membresía. Idempotente. |

### Canales y mensajes — `/api/workspace/:workspace_id/channels`

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| `POST` | `.../channels` | Miembro | Crea un canal (nombre único por workspace, descripción ≤ 200). |
| `GET` | `.../channels` | Miembro | Lista los canales del workspace. |
| `GET` | `.../channels/:channel_id` | Miembro | Detalle de un canal. |
| `PUT` | `.../channels/:channel_id` | `owner` / `admin` | Actualiza nombre y/o descripción. |
| `DELETE` | `.../channels/:channel_id` | `owner` / `admin` | Elimina el canal y sus mensajes. |
| `POST` | `.../channels/:channel_id/messages` | Miembro | Envía un mensaje (≤ 2000 caracteres). |
| `GET` | `.../channels/:channel_id/messages` | Miembro | Lista los mensajes con el emisor poblado, ordenados por fecha. |
| `PUT` | `.../channels/:channel_id/messages/:message_id` | Autor | Edita el mensaje y marca `editado: true`. |
| `DELETE` | `.../channels/:channel_id/messages/:message_id` | Autor / `owner` / `admin` | Elimina el mensaje. |

**Total: 26 operaciones documentadas en Swagger.**

---

## Códigos de error

| Código | Causa |
|---|---|
| `400` | Body incompleto o inválido, email con formato inválido, header `Authorization` ausente o malformado. |
| `401` | Token JWT inválido o expirado. |
| `403` | No es miembro del workspace, rol insuficiente o invitación de otro email. |
| `404` | Recurso no encontrado (usuario, workspace, canal, mensaje o membresía). |
| `500` | Error inesperado no controlado. |
| `503` | No se pudo conectar a MongoDB. |

---

## Documentación interactiva (Swagger)

| Recurso | Descripción |
|---|---|
| `/api/docs` | UI de Swagger. Usar **Authorize** con el `authToken` del login para probar los endpoints protegidos. |
| `/api/docs.json` | Spec OpenAPI 3.0 en JSON, para importar en Postman, Insomnia u otras herramientas. |

La colección de Postman ya exportada está en [`docs/postman/UTN-Slack-API.postman_collection.json`](../docs/postman/UTN-Slack-API.postman_collection.json).

La definición global vive en `src/docs/openapi.config.js` y cada endpoint se documenta con comentarios `@openapi` en `src/routes/*.router.js`.

---

## Invitaciones por mail

1. Un `owner` o `admin` llama a `POST .../members/invite` con `{ email, rol }`.
2. El backend valida que el usuario exista, esté verificado y no sea ya miembro.
3. Se firma un JWT con expiración de **7 días** y se envía el link a `/accept-invite`.
4. La persona invitada inicia sesión con ese email y ve quién la invitó y a qué workspace.
5. Al aceptar, `POST .../members/accept-invite` crea la membresía con `invitacion_aceptada: true`.

La membresía **no** existe hasta la aceptación, así que un invitado pendiente no aparece como miembro ni obtiene acceso.

---

## Ejemplo de uso

```bash
# 1. Registrarse
POST /api/auth/register
{ "nombre": "Gonza", "email": "gonza@mail.com", "password": "secreto123" }

# 2. Verificar la cuenta desde el link del mail (?verification_token=...)

# 3. Iniciar sesión (obtener token)
POST /api/auth/login
{ "email": "gonza@mail.com", "password": "secreto123" }
# → data.authToken

# 4. Usar el token en los endpoints protegidos
GET /api/workspace
Authorization: Bearer <authToken>
```

---

## Alcance

Implementado:

- Autenticación: registro con verificación por mail, login con JWT, reenvío del mail y reset de contraseña.
- Workspaces: CRUD completo, membresías, roles (`owner` / `admin` / `user`) e invitaciones por mail.
- Canales y mensajes: CRUD de canales y mensajes con permisos por autor y por rol.

Fuera de alcance del prototipo:

- Mensajes directos (`DirectMessage`): el modelo y el repositorio existen, pero no hay endpoints.
- Búsqueda de mensajes por término o rango de fechas.

---

## Despliegue (Vercel)

El proyecto se despliega como función serverless (`src/main.js` exporta `app`; `app.listen` solo corre en desarrollo).

- URL de producción: https://slackutn2026.vercel.app/
- Swagger en producción: https://slackutn2026.vercel.app/api/docs
- **Swagger UI:** `swagger-ui-express` sirve `swagger-ui-bundle.js`, el preset y el CSS desde `node_modules/swagger-ui-dist`. Como el bundler de Vercel no copia esos estáticos, `vercel.json` los incluye con `includeFiles`; sin eso la página queda en blanco (`Unexpected token '<'`).
- El selector **Servers** de la UI usa `URL_BACKEND` (si está definida) como servidor por defecto; conviene tenerla configurada también en Vercel.
- Variables de entorno a configurar en Vercel (las mismas de la tabla anterior):
  - `URL_BACKEND=https://slackutn2026.vercel.app`
  - `URL_FRONTEND=https://slack-utn-2026-sage.vercel.app`

---

## Notas técnicas

- **Express 5:** los params del path de montaje no se propagan al sub-router, por eso las rutas declaran el path completo (`/:workspace_id/channels`) montadas sobre `/api/workspace`.
- **Índice único:** `(id_usuario, espacio_trabajo)` impide dos membresías del mismo usuario en el mismo workspace.
- **Borrado en cascada:** al eliminar un workspace se borran sus membresías, canales y mensajes.
- **Mensajes directos (`DirectMessage`):** el modelo y el repositorio existen, pero no hay endpoints; quedan fuera del alcance del prototipo.
