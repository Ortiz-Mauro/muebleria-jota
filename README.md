# Mueblería Hermanos Jota

E-commerce de muebles para **Hermanos Jota**: catálogo, registro y login de usuarios, carrito y pedidos. El frontend es una SPA en React y el backend una API REST en Express con persistencia en MongoDB.

Proyecto del Grupo 06 — Certificación Avanzada Full Stack Developer (ITBA).  
Catálogo, administración de productos, autenticación de usuarios y flujo de pedidos.

---

## Integrantes

| Nombre | GitHub |
|---|---|
| Ivan Rosendo | [@ivanros02](https://github.com/ivanros02) |
| Pozuelo María Leal | [@mlealpozuelo](https://github.com/mlealpozuelo) |
| Ortiz Mauro | [@ortiz-mauro](https://github.com/ortiz-mauro) |
| Ricartes Pedro Leonel | [@ricartes123](https://github.com/ricartes123) |
| Arrueta Rolando | [@rolo-arrueta](https://github.com/rolo-arrueta) |

---

## Stack Tecnológico

- **Frontend:** React 19, Vite, React Router 7, CSS Modules
- **Backend:** Node.js, Express 5, Mongoose, MongoDB
- **Estado de usuario:** Context API para autenticación y carrito persistente
- **Autenticación:** JWT Bearer tokens y contraseñas protegidas con bcrypt
- **Base de datos:** MongoDB Atlas
- **Gestor de paquetes:** pnpm (también funciona con npm; ambos lockfiles están versionados)
- **Deploy:** Netlify (frontend) y Render (backend)

---

## Arquitectura

```text
 Navegador (SPA React, Netlify)             API REST (Express, Render)            MongoDB Atlas
┌──────────────────────────────┐  HTTPS   ┌────────────────────────────┐        ┌─────────────┐
│ React Router                 │  JSON    │ routes → middleware        │        │ products    │
│ AuthContext  (usuario + JWT) │ ───────► │   (authMiddleware: JWT)    │ ─────► │ users       │
│ CartContext  (carrito)       │ ◄─────── │ → controllers → services   │ ◄───── │ orders      │
│ services/api.js (fetch)      │          │ → models (Mongoose)        │        └─────────────┘
└──────────────────────────────┘          └────────────────────────────┘
```

**Flujo de autenticación**
1. El usuario se registra (`POST /api/auth/registro`) o inicia sesión (`POST /api/auth/login`). El backend hashea la contraseña con bcrypt al registrar y la compara al iniciar sesión, y devuelve un JWT firmado con `JWT_SECRET`.
2. `AuthContext` guarda el token en `localStorage`. `services/api.js` lo envía en cada request como `Authorization: Bearer <token>`.
3. Al recargar la página, `AuthContext` valida el token contra `GET /api/auth/perfil` y restaura la sesión; si el token es inválido o expiró, lo elimina.
4. En el backend, `authMiddleware` verifica el JWT en los endpoints protegidos y `requireAdmin` restringe las operaciones de administración. Al cerrar sesión se borra el token y se actualiza el estado global.

**Flujo de compra**
1. `CartContext` administra el carrito de forma global y lo persiste en `localStorage`.
2. "Finalizar compra" solo funciona con sesión activa; el pedido se envía con el JWT para asociarlo al usuario.
3. El backend (`orders.service`) ignora los precios que envía el cliente: calcula el total desde la base de datos y descuenta el stock de forma atómica, revirtiendo si falta stock.
4. Si el pedido se crea con éxito, el carrito se vacía automáticamente.

**Capas del backend:** `routes` (URLs y middleware) → `controllers` (HTTP) → `services` (lógica de negocio) → `models` (Mongoose).

---

## Estructura del Monorepo

```text
muebleria-jota/
├── .gitignore
├── README.md
├── backend/
│   ├── config/db.js
│   ├── controllers/             # auth, orders y products
│   ├── docs/products.http
│   ├── middleware/              # authMiddleware (JWT + requireAdmin), errorHandler, logger, notFound
│   ├── models/                  # Product, User y Order
│   ├── routes/                  # auth, orders y products
│   ├── scripts/                 # seed.js y seedAdmin.js
│   ├── services/                # auth, orders y products
│   ├── tests/                   # Tests HTTP/unitarios con node:test
│   ├── .env.example
│   ├── app.js
│   ├── package.json
│   └── server.js
└── client/
    ├── public/
    │   └── _redirects
    ├── src/
    │   ├── assets/
    │   ├── components/          # Folder-per-Component (incl. ProtectedRoute)
    │   ├── context/             # AuthContext y CartContext
    │   ├── pages/               # Catálogo, login, registro, perfil, carrito y pedidos
    │   ├── services/api.js      # Cliente HTTP, JWT y recursos de auth/productos/pedidos
    │   ├── utils/               # productImage.js y authRedirect.js
    │   ├── App.jsx
    │   └── main.jsx
    ├── .env.example
    ├── package.json
    ├── vercel.json
    └── vite.config.js
```

---

## Variables de Entorno

Antes de iniciar la aplicación en local o en producción, es necesario configurar los archivos `.env` a partir de los ejemplos provistos.

### Backend (`backend/.env`)

Basado en `backend/.env.example`:

| Variable | Ejemplo | Descripción |
|---|---|---|
| `PORT` | `3001` | Puerto del servidor API (en Render lo asigna la plataforma) |
| `MONGODB_URI` | `mongodb+srv://<usuario>:<password>@cluster0.mongodb.net/muebleria-jota?retryWrites=true&w=majority` | Cadena de conexión a MongoDB Atlas |
| `CORS_ORIGIN` | `http://localhost:5173` | Orígenes permitidos (separados por coma, sin `/` final). En producción: `https://regal-bombolone-9f4af7.netlify.app` |
| `JWT_SECRET` | `una-clave-aleatoria-segura` | Secreto privado usado para firmar y verificar tokens JWT (obligatorio al iniciar) |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | `admin@muebleriajota.com` | Opcionales; requeridas solo al ejecutar `pnpm run seed:admin` |

### Client (`client/.env`)

Basado en `client/.env.example`:

| Variable | Ejemplo | Descripción |
|---|---|---|
| `VITE_API_URL` | `http://localhost:3001` | URL base de la API backend. En producción: `https://muebleria-jota-backend.onrender.com` |

> **Nota de seguridad:** Nunca subas archivos `.env` con credenciales reales al repositorio. Están excluidos mediante el archivo `.gitignore`.

---

## Instalación y Ejecución Local

Requisitos previos:
- Node.js (v18 o superior)
- pnpm (`npm install -g pnpm`)
- Instancia de MongoDB (local o MongoDB Atlas)

```bash
git clone <url-del-repositorio>
cd muebleria-jota
```

### 1. Backend

```bash
cd backend
cp .env.example .env
# Editar .env con la URI de MongoDB correspondiente
pnpm install
pnpm run seed
pnpm run dev
```

El servidor quedará escuchando en `http://localhost:3001`.

### 2. Frontend

En otra terminal:

```bash
cd client
cp .env.example .env
pnpm install
pnpm run dev
```

La aplicación cliente quedará disponible en `http://localhost:5173`.

---

## Carga Inicial de Datos (Seed)

Desde la carpeta `backend/`:

```bash
pnpm run seed
```

> **Atención:** el script es destructivo. No ejecutarlo contra la base de producción sin acordarlo con el equipo.

El script limpia la colección `products` e inserta los 11 productos iniciales con stock y categorías asignadas.

Para crear o promover un usuario administrador (necesario para operar las rutas `/admin/*`), definí `ADMIN_EMAIL` y `ADMIN_PASSWORD` (y opcionalmente `ADMIN_NOMBRE`) en `backend/.env` y ejecutá:

```bash
pnpm run seed:admin
```

---

## Endpoints de la API REST

Base URL local: `http://localhost:3001` · Producción: `https://muebleria-jota-backend.onrender.com`

- **GET `/`**: Health check general de la API.
- **GET `/api/productos`**: Lista completa de productos (soporta filtros por query: `?categoria=Living&destacado=true`).
- **GET `/api/productos/:id`**: Detalle de un producto por su `_id` de Mongo. Responde `200` o `404` si no existe.
- **POST `/api/productos`**: Crea un nuevo producto. Requiere JWT con rol `admin`. Responde con status **`201 Created`**.
- **PUT `/api/productos/:id`**: Actualiza datos de un producto existente con validación de schema. Requiere JWT con rol `admin`. Responde `200`.
- **DELETE `/api/productos/:id`**: Elimina un producto por su ID. Requiere JWT con rol `admin`. Responde `200`.
- **POST `/api/auth/registro`**: Registra un usuario con rol `cliente` y devuelve usuario y JWT. Las contraseñas se almacenan con bcrypt.
- **POST `/api/auth/login`**: Valida email y contraseña y devuelve usuario y JWT.
- **GET `/api/auth/perfil`**: Devuelve el perfil del usuario autenticado. Requiere `Authorization: Bearer <token>`.
- **POST `/api/pedidos`**: Crea un pedido autenticado; calcula precios y total desde la base de datos y descuenta stock de forma atómica.
- **GET `/api/pedidos/mis-pedidos`**: Devuelve el historial del usuario autenticado.

El cliente restaura la sesión validando el JWT contra `/api/auth/perfil`; un token inválido o expirado se elimina del almacenamiento local. El carrito se mantiene en `localStorage` y el checkout requiere una sesión activa.

Colección de pruebas manuales HTTP disponible en `backend/docs/products.http`.

### Rutas del Frontend

| Ruta | Acceso | Descripción |
|---|---|---|
| `/` | Pública | Home |
| `/productos` | Pública | Catálogo |
| `/productos/:id` | Pública | Detalle de producto |
| `/contacto` | Pública | Formulario de contacto |
| `/carrito` | Pública | Carrito; finalizar la compra requiere sesión |
| `/login` | Pública | Inicio de sesión |
| `/registro` | Pública | Registro de usuario |
| `/perfil` | **Protegida** (usuario logueado) | Perfil del usuario |
| `/mis-pedidos` | **Protegida** (usuario logueado) | Historial de pedidos del usuario |
| `/admin/crear-producto` | **Protegida** (rol `admin`) | Alta de producto |
| `/admin/editar-producto/:id` | **Protegida** (rol `admin`) | Edición de producto |

Las rutas protegidas usan el componente `<ProtectedRoute>`: sin sesión redirigen a `/login` y, si se exige un rol que el usuario no tiene, vuelven a `/`. La navegación también cambia según el usuario esté logueado o no.

---

## Configuración de Deploy

### Backend (Render)
- **Tipo:** Web Service, **Root Directory:** `backend`
- **Build Command:** `pnpm install` (o `npm install`)
- **Start Command:** `pnpm start` (o `node server.js`)
- **Variables de entorno:**

| Variable | Valor en producción |
|---|---|
| `MONGODB_URI` | Cadena de conexión privada de MongoDB Atlas (cargarla solo en el panel de Render, nunca en el repo) |
| `CORS_ORIGIN` | `https://regal-bombolone-9f4af7.netlify.app` (sin `/` final) |
| `JWT_SECRET` | Secreto aleatorio y privado para firmar JWT (configurarlo en Render, no en el repositorio) |
| `PORT` | Lo asigna Render automáticamente; no hace falta definirlo |

- En MongoDB Atlas, **Network Access** debe permitir las IPs de Render (por ejemplo `0.0.0.0/0`).

### Frontend (Netlify)
- **Base directory:** `client`
- **Build Command:** `pnpm run build` (o `npm run build`)
- **Publish directory:** `dist`
- **Variable de entorno (Site configuration → Environment variables):**

| Variable | Valor en producción |
|---|---|
| `VITE_API_URL` | `https://muebleria-jota-backend.onrender.com` |

- Vite incorpora `VITE_API_URL` **en tiempo de build**: después de crearla o modificarla hay que volver a desplegar (*Trigger deploy → Clear cache and deploy site*).
- Como respaldo, si `VITE_API_URL` no está definida en un build de producción, el cliente usa `https://muebleria-jota-backend.onrender.com`.
- **Soporte SPA (recarga en rutas internas):** `client/public/_redirects` (Netlify) y `client/vercel.json` (Vercel).

---

## Links de Deploy

| Recurso | URL |
|---|---|
| Repositorio GitHub | https://github.com/Ortiz-Mauro/muebleria-jota |
| Frontend (Netlify) | https://regal-bombolone-9f4af7.netlify.app/ |
| Backend (Render) | https://muebleria-jota-backend.onrender.com/ |
| Endpoint de productos | https://muebleria-jota-backend.onrender.com/api/productos |

> El backend usa el plan gratuito de Render: tras un período de inactividad la primera request puede tardar ~20-60 segundos en responder (arranque en frío).

---

## Scripts Disponibles

| Directorio | Comando | Descripción |
|---|---|---|
| `backend/` | `pnpm start` | Inicia el servidor backend en producción |
| `backend/` | `pnpm run dev` | Inicia el servidor en modo desarrollo (`--watch`) |
| `backend/` | `pnpm run seed` | Ejecuta el script de carga de productos |
| `backend/` | `pnpm run seed:admin` | Crea o promueve un usuario administrador desde variables de entorno |
| `backend/` | `pnpm test` | Ejecuta la suite de tests del backend (`node --test`) |
| `client/` | `pnpm run dev` | Inicia el servidor de desarrollo de Vite |
| `client/` | `pnpm run build` | Compila la aplicación React para producción |
| `client/` | `pnpm run preview` | Previsualiza el build de producción en local |
| `client/` | `pnpm run lint` | Ejecuta linter con Oxlint |
