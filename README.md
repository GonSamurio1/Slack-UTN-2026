# UTN Slack

Clon simplificado de **Slack** desarrollado como trabajo práctico: espacios de trabajo con miembros y roles, canales y mensajes vía API REST (sin tiempo real), autenticación con JWT y verificación de cuenta por mail.

- **Backend:** Node.js + Express 5 + MongoDB (Mongoose) → [`BackEnd/README.md`](./BackEnd/README.md)
- **Frontend:** React 19 + Vite + React Router → [`FrontEnd/README.md`](./FrontEnd/README.md)
- **Bitácora de implementación:** [`docs/REGISTRO-TECNICO.md`](./docs/REGISTRO-TECNICO.md)

---

## Funcionalidades

- Registro con verificación de email, reenvío del mail y login con JWT (7 días).
- Recuperación de contraseña por mail (`forgot-password` / `reset-password`).
- CRUD de espacios de trabajo, con roles **owner / admin / user**.
- Invitaciones por mail con aceptación: la membresía se crea recién cuando la persona invitada acepta.
- CRUD de canales dentro de cada workspace.
- Mensajes de canal: enviar, listar, editar y eliminar (con permisos por autor y por rol).
- Rutas protegidas en el front y endpoints protegidos en el back.
- Layout responsive, con header y logout siempre accesibles en mobile.
- Documentación interactiva de la API con Swagger.

---

## Stack

| Capa | Tecnologías |
|---|---|
| Backend | Express 5, Mongoose 9, MongoDB, JWT, bcrypt, Nodemailer, Swagger |
| Frontend | React 19, Vite 8, React Router 7, CSS plano |
| Deploy | Vercel (backend serverless + frontend estático) |

---

## Demo

| Servicio | URL |
|---|---|
| Frontend | [slack-utn-2026-sage.vercel.app](https://slack-utn-2026-sage.vercel.app/) |
| Backend | [slackutn2026.vercel.app](https://slackutn2026.vercel.app/) |
| Swagger | [slackutn2026.vercel.app/api/docs](https://slackutn2026.vercel.app/api/docs) |

---

## Estructura del repositorio

```
UTN_Slack/
├── BackEnd/            # API REST (Express + MongoDB)
├── FrontEnd/           # SPA (React + Vite)
├── docs/               # Registro técnico
├── referencias/        # Consigna y prototipo
└── README.md
```

---

## Cómo correrlo localmente

Requiere **Node.js 20+** y una base **MongoDB** (Atlas o local).

### 1. Backend

```bash
cd BackEnd
npm install
# crear BackEnd/.env con las variables de BackEnd/README.md
npm run dev
```

Queda en `http://localhost:8080` (o el `PORT` configurado). La documentación de la API está en `http://localhost:8080/api/docs`.

### 2. Frontend

En otra terminal:

```bash
cd FrontEnd
npm install
# crear FrontEnd/.env con VITE_APP_URL_BACKEND=http://localhost:8080
npm run dev
```

Queda en `http://localhost:5173`.

---

## Requisitos del trabajo práctico

| Requisito | Estado |
|---|---|
| CRUD de Workspace | ✅ |
| CRUD de Member | ✅ (alta por invitación, edición de rol y expulsión) |
| Registro, verificación de email y login | ✅ |
| JWT con expiración y rutas protegidas | ✅ |
| Contraseñas hasheadas con bcrypt | ✅ |
| Variables de entorno con dotenv | ✅ |
| Envío de mails con Nodemailer | ✅ |
| MongoDB como base de datos | ✅ |
| Arquitectura en capas | ✅ (`routes → middlewares → controllers → services/repositories → models`) |
| Middlewares: CORS, autenticación y manejo de errores | ✅ |
| Validación de input | ✅ en controllers/services (no como middleware dedicado) |
| Documentación de endpoints | ✅ en `BackEnd/README.md` + Swagger |
| README por proyecto | ✅ `BackEnd/README.md` y `FrontEnd/README.md` |
| Postman collection | ✅ [`docs/postman/UTN-Slack-API.postman_collection.json`](./docs/postman/UTN-Slack-API.postman_collection.json) (26 requests) |
| URLs de producción | ✅ frontend y backend publicados (ver [Demo](#demo)) |

---

## Notas

- El backend expone la spec OpenAPI en `/api/docs.json`, lista para importar en Postman o Insomnia.
- **Colección de Postman:** importá [`docs/postman/UTN-Slack-API.postman_collection.json`](./docs/postman/UTN-Slack-API.postman_collection.json). Trae los 26 endpoints agrupados por recurso. Revisá que `baseUrl` apunte al backend (`https://slackutn2026.vercel.app` o `http://localhost:8080`) y ejecutá **Login** una vez: el script de la request guarda el JWT en la variable `token`, que ya usan el resto de las requests protegidas.
- El detalle de cada bloque de trabajo, con las verificaciones end-to-end, está en [`docs/REGISTRO-TECNICO.md`](./docs/REGISTRO-TECNICO.md).
