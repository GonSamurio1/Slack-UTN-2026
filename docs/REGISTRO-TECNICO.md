# Registro técnico

Bitácora de implementación del proyecto **UTN Slack** (clon simplificado de Slack). Conserva el detalle de cada bloque de trabajo: qué se hizo, qué archivos se tocaron y cómo se verificó. La documentación de uso está en el [README raíz](../README.md), en [`BackEnd/README.md`](../BackEnd/README.md) y en [`FrontEnd/README.md`](../FrontEnd/README.md).

---

## Estado general

| Área | Estado |
|---|---|
| Backend (Express + MongoDB) | Completo: auth, workspaces, miembros, invitaciones, canales y mensajes. |
| Frontend (React + Vite) | Completo: todas las pantallas del prototipo, responsive. |
| Documentación | READMEs por proyecto + Swagger + este registro. |

### Tareas

**1. Backend: canales + mensajes + miembros**
- [x] 1.1 Channels CRUD — router + controller + service sobre los repos existentes (17/11/2026, 15/15 pruebas end-to-end).
- [x] 1.2 Messages — listar y enviar mensajes de canal (17/11/2026, 21/21 e2e, incluye permisos de autor/owner con segundo usuario temporal).
- [x] 1.3 Agregar miembro al workspace por email (19/11/2026, 18/18 e2e) → luego reemplazado por invitación con aceptación.
- [x] 1.4 Fixes: `req.params.userId`, `req.body` undefined, `console.log` con datos personales y `new: true` deprecado (19/11/2026).
- [x] 1.5 Editar rol de miembro: `PUT /api/workspace/:workspace_id/members/:member_id` con jerarquía de roles (21/11/2026).

**2. Frontend: WorkspaceScreen + canales**
- [x] 2.1 `WorkspaceScreen`: header, `useChannelsList`, `useMemberList`, botón "Add member" (17/11/2026).
- [x] 2.2 `ChannelContext` + vista de canal: enviar, editar y borrar mensajes propios (17/11/2026).
- [x] 2.3 Pantalla de crear canal (17/11/2026).
- [x] 2.4 Logout (17/11/2026).
- [x] 2.5 CRUD de workspaces en el front: editar y borrar (21/11/2026).

**3. Entregables**
- [x] 3.1 READMEs con documentación de endpoints y del front.
- [x] 3.2 Postman collection en `docs/postman/UTN-Slack-API.postman_collection.json`.
- [x] 3.3 URLs de producción registradas en los READMEs (front: https://slack-utn-2026-sage.vercel.app/ · back: https://slackutn2026.vercel.app/).

---

## Fix: header accesible en mobile

El profe marcó que en vista de celular el botón "Cerrar sesión" quedaba inaccesible por el scroll. La causa era doble: el header del workspace ponía `← Inicio` + nombre + `Editar espacio` + `Eliminar espacio` + `Cerrar sesión` en una sola fila sin `flex-wrap` (mínimo ~506px, desbordaba a lo ancho en un celular de 390px y el último botón quedaba fuera de pantalla), y además la página scrolleaba porque el shell medía `100vh`.

- **Header del workspace:** `flex-wrap` en `≤768px` con las acciones en una segunda fila alineadas a la derecha; `min-width: 0` en el bloque de nombre; header `sticky` con fondo; `overflow: hidden` como red de seguridad.
- **Shell de altura fija:** `WorkspaceScreen` y `HomeScreen` pasan a `height: 100dvh; overflow: hidden`, con el sidebar (desktop) o el layout (mobile) y la lista scrolleando por dentro. El header queda siempre visible. `ChannelScreen` pasa de `100vh` a `100dvh`.
- **Home:** la barra de pestañas + logout quedó fuera de la zona scrolleable (`home-screen__scroll`).
- **Etiquetas en mobile:** "Editar espacio" → "Editar", "Eliminar espacio" → "Eliminar", "Cerrar sesión" → "Salir", con `aria-label` completo.
- **Accesibilidad táctil:** los botones del header tienen `min-height: 40px` en mobile (antes ~28px).
- Verificado: sin scroll horizontal en 360×640 ni 390×844, botón visible y clickeable, desktop sin cambios, `npm run build` OK.

---

## Fix N+1 en el Home

El profe marcó que el Home pedía `GET /api/workspace` y después un `GET /api/workspace/:id/members` por cada workspace solo para el contador y los avatares. Se unificó en un solo fetch.

- **Backend:** `memberRepository.getAllWorkspaceByUserId` devuelve cada workspace con `member_count` (total) y `members` (hasta 5, para los avatares). Se resuelve con **2 `find` fijos** (cada uno con su `populate`), sin importar cuántos workspaces haya: membresías del usuario + todos los miembros de esos workspaces en un solo `find` con `$in`, agrupados en memoria. Filtra `invitacion_aceptada: true` y descarta membresías huérfanas.
- **Frontend:** `hooks/useWorkspaceList.jsx` quedó con un único `getAllWorkspaces`; se eliminó el segundo `useEffect`, `Promise.allSettled` y el estado `workspaces_with_members`.
- **Docs:** schema `UserWorkspaceItem` de OpenAPI actualizado con `member_count` y `members`.
- `GET /api/workspace/:id/members` sigue existiendo para el sidebar del `WorkspaceScreen`.

---

## CRUD de workspaces y miembros

- **Backend:** `PUT /api/workspace/:workspace_id/members/:member_id` (`updateMemberRole`) con `authMiddleware` + `workspaceMiddleware(['owner','admin'])`. Valida rol destino (`admin`/`user`), que la membresía exista en el workspace, que no sea el `owner` y que un `admin` no modifique a otro `admin`. `updateRoleById` filtra por `_id` y workspace. Bloque `@openapi` agregado (el path expone `delete` + `put`).
- **Frontend servicios:** `updateWorkspace`, `deleteWorkspace`, `updateWorkspaceMember` y `deleteWorkspaceMember` en `workspaceService.js`.
- **Frontend pantallas:** `EditWorkspaceScreen` (`/workspace/:workspace_id/edit`) y `DeleteWorkspace` en el header de `WorkspaceScreen`; link "Editar espacio" visible para owner/admin, botón de borrar solo para owner.
- **Acciones de miembro:** en `MemberList`, select de rol y botón de expulsión con confirmación, visibles según la jerarquía del backend.

---

## Fixes 1.4

- **Logs con datos personales eliminados:** `workspace.middleware.js`, `member.repository.js`, `user.repository.js` y `bcrypt.util.js`.
- **`error.middleware.js`:** registra solo `error.message` y el stack, no el objeto completo.
- **Mongoose 9:** `new: true` reemplazado por `returnDocument: 'after'` en los repositorios `channel`, `member`, `message-channel`, `workspace` y `direct-message`.
- Se conservan únicamente los logs operativos de arranque y conexión (`main.js`, `mongo.config.js`).

Verificado: sin `console.log` de PII ni `new: true` en `BackEnd/src` (grep), sintaxis OK en los 9 archivos y e2e de 1.3 **18/18 OK** con el log del servidor limpio.

---

## Invitaciones por mail con aceptación

Se reemplazó el alta directa por **invitación por mail con aceptación**. La membresía **no** se crea al invitar: se crea recién cuando la persona invitada acepta desde `/accept-invite`. La invitación es un JWT firmado que expira a los 7 días y no se guarda nada en la base hasta la aceptación, así que un invitado pendiente nunca aparece como miembro ni obtiene acceso al workspace.

Endpoints:
- `POST /api/workspace/:workspace_id/members/invite` — (owner/admin) body `{ email, rol }`. Valida email, usuario existente y verificado, que no sea ya miembro y el rol (`admin`/`user`). Envía el mail con el link y responde `200`. **No crea la membresía.**
- `GET /api/workspace/:workspace_id/members/invitation?invitation_token=...` — (autenticado con el email invitado) vista previa: quién invitó, workspace y rol. Sin efectos secundarios.
- `POST /api/workspace/:workspace_id/members/accept-invite` — (autenticado con el email invitado) body `{ invitation_token }`. Crea la membresía con `invitacion_aceptada: true`. Es idempotente: si ya es miembro responde `200` con `already_member: true`.

Archivos:
- `src/controllers/workspace.controller.js` — `inviteMember`, `getInvitationPreview`, `acceptInvite`
- `src/routes/workspace.router.js` — rutas + bloques `@openapi`
- `src/utils/email-templates/workspace-invite.template.js` (nuevo)
- `member.repository.js` y modelo `Member` — sin cambios estructurales (`invitacion_aceptada` se guarda en `true`)

Front:
- `src/services/workspaceService.js` — `inviteWorkspaceMember`, `getWorkspaceInvitation`, `acceptWorkspaceInvite`
- `src/Components/AddMember/` — ahora invita ("Enviar invitación") y avisa que se envió el mail
- `src/Screens/AcceptInviteScreen/` (nuevo) — muestra quién te invitó y a qué workspace
- `src/Middlewares/AuthMiddleware.jsx` — guarda el destino en `?redirect=`
- `src/Screens/LoginScreen/LoginScreen.jsx` — navega al `redirect` validando que sea una ruta interna
- `src/App.jsx` — ruta protegida `/accept-invite`

Verificado: e2e contra la API real (13/13 OK): preview OK, otro email 403, token expirado 400, token de otro tipo 400, accept 201, accept idempotente 200, preview `already_member`, usuario inexistente 404, rol `owner` 400, ya miembro 400, sin permisos 403 y lista incluye al invitado; usuarios/workspace temporales borrados al final. `npm run build` OK y OpenAPI expone las 3 rutas nuevas sin warnings.

---

## Crear canal + Logout

**Crear canal:**
- `src/services/channelService.js` — `createChannel(workspace_id, name, description)` (POST `.../channels`)
- `src/Screens/CreateChannelScreen/` (nuevo) — molde idéntico a `CreateWorkspaceScreen`: `useForm` + `useRequest` + `TextField`/`TextAreaField`/`Button`/`Alert`; descripción con `maxLength` 200; al crear, redirige a `/workspace/:workspace_id`
- Ruta `/workspace/:workspace_id/channel/new` en `App.jsx`
- `ChannelList` — link "+ Crear canal" al pie

**Logout:**
- `src/Components/LogoutButton/` (nuevo) — `localStorage.removeItem('auth_token')` + `navigate('/login')`
- Ubicado en la fila de tabs del Home y en el header del `WorkspaceScreen`

Verificado: `npm run build` OK + smoke test del dev server.

---

## Vista de canal con mensajes

Pantalla tipo chat que reemplazó el placeholder de `ChannelScreen`.

- `src/Contexts/ChannelContext.jsx` (nuevo) — provider en la ruta `/workspace/:workspace_id/channel/:channel_id`; expone `useChannel` y `useChannelMessages`, más `reloadChannel`/`reloadChannelMessages`.
- `src/services/channelService.js` — `getChannelById`, `getChannelMessages`, `createChannelMessage`, `updateChannelMessage`, `deleteChannelMessage`.
- `src/utils/currentUser.js` (nuevo) — `getAuthUserId()` / `getAuthUserName()`: decodifica el payload del JWT (sin verificar firma) para marcar los mensajes propios.
- `src/Components/MessageList/` (nuevo) — avatar + nombre + hora + contenido, "(editado)" si aplica, "(vos)" en los propios; auto-scroll al último mensaje; editar con textarea inline y eliminar con confirmación solo en mensajes propios; estados de carga/error/empty.
- `src/Screens/ChannelScreen/` — header con `# nombre` y descripción, área de mensajes scrolleable y barra de envío abajo.

Detalles:
- El envío recarga la lista completa (refetch) en vez de insertar el mensaje a mano: garantiza orden y emisor poblado correctos.
- Permisos visuales: editar/borrar solo se muestran en mensajes propios (el backend además permite borrar a owner/admin).
- `maxLength={2000}` en inputs, igual al límite del backend.

Verificado: `npm run build` OK + smoke test del dev server.

---

## WorkspaceScreen

Layout según el prototipo (`referencias/Prototipo.png.png`): header del workspace arriba, sidebar con `ChannelList` + `MemberList` + "Add member", área principal para la vista del canal.

- `src/Contexts/WorkspaceContext.jsx` — consulta la lista de canales y expone `useWorkspace`, `useChannelsList` y `useMemberList`.
- `src/services/channelService.js` (nuevo) — `getChannels(workspace_id)`.
- `src/Components/ChannelList/` (nuevo) — lista `# nombre`, links a `/workspace/:workspace_id/channel/:channel_id`.
- `src/Components/MemberList/` (nuevo) — avatares con inicial y color, nombre, email y rol traducido (Propietario/Administrador/Miembro).
- `src/Screens/WorkspaceScreen/` — header (nombre + descripción + volver al inicio), sidebar, área principal, responsive.
- `src/Components/Form/Button.jsx` — prop `onClick`.

Verificado: `npm run build` OK + smoke test del dev server.

---

## Mensajes de canal

Endpoints (JWT + `workspaceMiddleware`; todos validan que el canal exista y pertenezca al workspace):
- `POST /api/workspace/:workspace_id/channels/:channel_id/messages` — enviar mensaje (cualquier miembro). 400 si contenido vacío o >2000 caracteres.
- `GET /api/workspace/:workspace_id/channels/:channel_id/messages` — listar mensajes ordenados por fecha (asc), con `populate` del emisor.
- `PUT .../messages/:message_id` — editar (solo el **autor**; marca `editado: true`).
- `DELETE .../messages/:message_id` — eliminar (el **autor**, o **owner/admin** del workspace).

Archivos:
- `src/services/message-channel.services.js` (nuevo) — reutiliza `getChannelById` del 1.1 para validar el canal
- `src/controllers/message-channel.controller.js` (nuevo)
- `src/routes/channel.router.js` — 4 rutas nuevas con `@openapi`
- `src/repositories/message-channel.repository.js` — `getMessageById(messageId, channel_id)`; orden por `fecha_creacion` ascendente
- `src/docs/openapi.config.js` — esquemas `ChannelMessage` y `ChannelMessageWithEmisor`

Nota Swagger/YAML: las descripciones de la doc no pueden contener `:` sin comillas (rompe el parseo de `swagger-jsdoc`). Si pasa, el servidor arranca igual pero la spec queda incompleta — revisar el warning "Not all input has been taken into account".

Verificado con pruebas end-to-end (con segundo usuario temporal para probar permisos): 21/21 OK.

---

## Channels CRUD

Endpoints (todos requieren JWT; `workspaceMiddleware` valida membresía):

- `POST /api/workspace/:workspace_id/channels` — crear canal (cualquier miembro). 400 si falta nombre, descripción >200 o nombre repetido en el workspace.
- `GET /api/workspace/:workspace_id/channels` — listar canales.
- `GET /api/workspace/:workspace_id/channels/:channel_id` — detalle (404 si no existe o no pertenece al workspace).
- `PUT /api/workspace/:workspace_id/channels/:channel_id` — actualizar (owner/admin).
- `DELETE /api/workspace/:workspace_id/channels/:channel_id` — eliminar (owner/admin).

Archivos:
- `src/services/channel.services.js` (nuevo) — validaciones: nombre obligatorio, descripción ≤200, nombre único por workspace (case-insensitive), canal debe pertenecer al workspace de la URL
- `src/controllers/channel.controller.js` (nuevo)
- `src/routes/channel.router.js` (nuevo) — con comentarios `@openapi`
- `src/repositories/channel.repository.js` — `getChannelById(channelId, workspace_id)`
- `src/main.js` — montaje en `/api/workspace`
- `src/docs/openapi.config.js` — tag `Channels` + esquema `Channel`

Nota Express 5: los params del path de montaje (`app.use('/api/workspace/:workspace_id/channels', ...)`) **no se propagan** al `req.params` del sub-router. Por eso el router declara las rutas con el path completo (`/:workspace_id/channels`) montado sobre `/api/workspace`.

Verificado con pruebas end-to-end (workspace temporal creado y borrado): 15/15 OK.

---

## Edición y borrado de canales en la UI

Se completó el CRUD de canales en el front: el backend ya tenía `PUT` y `DELETE`, pero ninguna pantalla los usaba.

- `channelService.js` — `updateChannel` (PUT) y `deleteChannel` (DELETE).
- `ChannelScreen.jsx` — el header muestra "Editar canal" y "Eliminar canal" solo para `owner`/`admin`. El rol se deduce de `GET /api/workspace/:workspace_id/members` + `getAuthUserId()`, igual que en `WorkspaceScreen`.
- Edición inline: nombre obligatorio y descripción ≤200; al guardar se cierra el formulario y se recarga el canal (`reloadChannel`).
- Borrado con confirmación: al aceptar vuelve al workspace, cuya lista de canales se consulta de nuevo.
- `channel.services.js` — el borrado ahora elimina también los mensajes del canal con `deleteManyByChannelId`. Antes quedaban huérfanos en la base.
- Responsive: en mobile el header pasa a dos filas y las etiquetas se acortan a "Editar" / "Eliminar", con botones de 40px.

Verificado: `npm run build` OK (83 módulos) y prueba contra MongoDB real del borrado en cascada (canal con 2 mensajes → 0 mensajes y canal eliminado).

---

## Aviso de permisos al invitar miembros

El backend ya exigía `owner`/`admin` para invitar (`POST .../members/invite`), pero el front mostraba el formulario a cualquier miembro y el `403` aparecía recién al enviar.

- `WorkspaceScreen` pasa `can_manage={can_edit}` a `AddMember` y lo renderiza recién cuando cargó `members_response`, para no mostrar un aviso equivocado mientras se resuelve el rol.
- Si un `user` hace clic en "Add member", no se abre el formulario: se muestra un `Alert` informativo con "No podés agregar miembros: solo los propietarios y administradores pueden hacerlo."
- Si el usuario es `owner`/`admin`, el formulario de invitación funciona como antes.
- Si otro owner lo asciende a `admin` y la lista se recarga, el aviso se limpia solo.

---

## Rediseño visual de acceso y formularios

Se adaptaron las pantallas de acceso y formularios a la referencia `referencias/Referencia register.png`, manteniendo el responsive para celulares.

- `Components/AuthLayout/` (nuevo) — layout compartido: fondo blanco, columna centrada (hasta 560px para el título y 400px para el formulario), logo de Slack (isotipo + wordmark), título grande, bajada y cuerpo del formulario. Expone clases reutilizables `.auth-form`, `.auth-hint`, `.auth-link`, `.auth-text` y `.auth-loader`.
- Logo: se tomó `referencias/logoSLACK.png`, se le quitó el fondo de tablero incrustado y se guardó con transparencia real en `src/assets/slack-logo.png`. La misma imagen se copió a `public/slack-logo.png` para que los mails la puedan mostrar desde `${URL_FRONTEND}/slack-logo.png`.
- Títulos en Open Sans 700, más chicos: hasta 40px en desktop y 27px en mobile.
- Parábolas moradas decorativas arriba y abajo (mismo violeta `--primary` de los botones), dibujadas como fondos con `radial-gradient` para que siempre queden detrás del contenido. El `padding` de `.auth-screen` se calcula con `--curve-height` + `--curve-gap`, así el logo y los textos nunca tocan el morado; en mobile la curva baja a 56px.
- Los mails de verificación, restablecimiento e invitación también muestran el logo real (`${URL_FRONTEND}/slack-logo.png`) junto al wordmark "slack", en el header violeta.
- El Home cambió solo el logo de bienvenida (entre "Espacios de trabajo" y "Bienvenido a Slack"): `Components/Logo` ahora usa `src/assets/slack-logo.png`. Las imágenes de los espacios de trabajo quedaron como estaban.
- Pantallas migradas: `LoginScreen`, `RegisterScreen`, `ForgotPasswordScreen`, `ResetPasswordScreen`, `ResendEmailVerificationScreen`, `VerifyEmailScreen`, `CreateWorkspaceScreen`, `EditWorkspaceScreen`, `CreateChannelScreen` y `AcceptInviteScreen`.
- Cada pantalla tiene su propio título y bajada (iniciar sesión, crear cuenta, restablecer contraseña, crear workspace, crear canal, etc.).
- `TextField.css` — inputs con borde visible y esquinas de 8px; el foco agrega un anillo suave en el color principal.
- En mobile el contenido se alinea arriba, el logo y el título se achican y los formularios reducen el espacio entre campos.
- `HomeScreen`, `WorkspaceScreen` y `ChannelScreen` conservan su diseño anterior, como se pidió.
- Se eliminaron los CSS por pantalla que quedaron sin uso al centralizar el layout.

Verificado: `npm run build` OK (78 módulos) y asset del logo incluido en `dist/`.

---

## Fix: Swagger UI en blanco en Vercel

En el deploy público `/api/docs` quedaba en blanco. La consola mostraba `Uncaught SyntaxError: Unexpected token '<'` en `swagger-ui-bundle.js` y `SwaggerUIBundle is not defined`: los pedidos de `swagger-ui-bundle.js`, `swagger-ui-standalone-preset.js` y `swagger-ui.css` devolvían el HTML de la propia página con `Content-Type: text/html` (3106 bytes).

Causa: `swagger-ui-express` sirve esos assets con `express.static` desde `node_modules/swagger-ui-dist`, y el bundler de Vercel no copia los archivos estáticos de esa dependencia dentro de la función. El HTML y `swagger-ui-init.js` (que se generan en memoria) sí funcionaban, por eso la página quedaba vacía en vez de dar 404.

Fix: `BackEnd/vercel.json` agrega los archivos con `includeFiles` dentro del build de `@vercel/node`:

```json
"config": {
  "includeFiles": [
    "node_modules/swagger-ui-dist/swagger-ui-bundle.js",
    "node_modules/swagger-ui-dist/swagger-ui-standalone-preset.js",
    "node_modules/swagger-ui-dist/swagger-ui.css",
    "node_modules/swagger-ui-dist/favicon-16x16.png",
    "node_modules/swagger-ui-dist/favicon-32x32.png"
  ]
}
```

Verificado en producción: `/api/docs/swagger-ui-bundle.js` responde `text/javascript` (1.732.839 bytes), `/api/docs/swagger-ui.css` responde `text/css` (187.956 bytes) y la UI carga con los endpoints. `/api/docs.json` sigue disponible para importar en Postman.

---

## Colección de Postman

La colección se importó desde `/api/docs.json`, se exportó en **Collection v2.1** y quedó en `docs/postman/UTN-Slack-API.postman_collection.json`.

- **26 requests** agrupadas por recurso: `auth` (6), `workspace` (5), `members` (6), `channels` (5) y `messages` (4).
- **Variables de colección:** `baseUrl` = `https://slackutn2026.vercel.app`, `baseUrl1` = `http://localhost:8080` (para probar contra el backend local) y `token` vacía.
- **Auth:** Bearer `{{token}}` a nivel de colección; `register` y `login` van sin auth.
- **Login automático:** la request de login tiene un test script que guarda `data.authToken` en `token`, así que con ejecutarla una vez quedan autenticadas todas las requests protegidas.
- Los bodies usan datos de ejemplo (`gonza@mail.com` / `secreto123`, ids de ejemplo), sin credenciales reales.

Verificado: el archivo es JSON válido según el schema v2.1, tiene las 26 requests y no contiene credenciales ni tokens reales.
