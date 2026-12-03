# Fotaza 2

Aplicación web de comunidad fotográfica para compartir, explorar, valorar y gestionar imágenes. Proyecto desarrollado con **Node.js + Express + Pug + Sequelize + PostgreSQL** (renderizado del lado del servidor, sin frameworks SPA).

## Funcionalidades implementadas

- **Autenticación y roles**: registro/login, sesiones, usuarios registrados y validador/moderador.
- **Publicaciones**: título, descripción opcional, una o más imágenes, etiquetas, marca de agua opcional en imágenes con licencia, control de estado.
- **Interacción social**: comentarios (cerrables por el autor), denuncias de comentarios, valoración por imagen (1-5, sin auto-voto, una por usuario), seguir/dejar de seguir usuarios.
- **Feed y ranking**: feed público, destacados, feed “Publicaciones de usuarios que sigo”.
- **Denuncias y moderación**: denuncias de publicaciones, cola de moderación para validador, desestimar o dar de baja; inhabilitación de cuenta al acumular 3 publicaciones dadas de baja.
- **Interés de compra**: botón “Me interesa” notifica al autor y abre mensajería privada.
- **Mensajería**: conversaciones privadas entre usuarios.
- **Notificaciones**: comentarios, valoraciones, seguimiento e interés de compra; listado y marcado como leídas.
- **Colecciones/Favoritos**: favoritos privados y colecciones personalizadas privadas, sin duplicados.
- **Búsqueda combinable**: por título/descripción, autor, etiqueta y licencia.

## Tecnologías

- Node.js, Express 5
- Pug (server-side rendering)
- Sequelize 6 + PostgreSQL
- express-session + bcrypt
- Multer + Cloudinary + Sharp
- CSS

## Instalación local

### 1. Clonar e instalar

```bash
git clone <URL_DEL_REPOSITORIO>
cd Fotaza2-prod
npm install
```

### 2. Configurar variables de entorno

Crear un archivo `.env` tomando como base `.env.example`:

```env
PORT=3000
NODE_ENV=development

DB_USER=postgres
DB_PASSWORD=tu_contraseña_de_bd
DB_NAME=fotaza
DB_HOST=127.0.0.1
DB_PORT=5432
DB_SSL=false

SESSION_KEY=una_clave_secreta_larga_y_segura

CLOUDINARY_CLOUD_NAME=tu_cloud_name
CLOUDINARY_API_KEY=tu_api_key
CLOUDINARY_API_SECRET=tu_api_secret
```

> Para subir imágenes reales se requiere configurar Cloudinary. Sin Cloudinary, la carga de publicaciones con imágenes fallará.

### 3. Crear base de datos

En PostgreSQL:

```sql
CREATE DATABASE fotaza;
```

### 4. Inicializar esquema y datos de prueba

```bash
npm run db:init
```

Este comando sincroniza modelos y ejecuta el seed (`seeders/seed.js`).

### 5. Ejecutar la aplicación

```bash
npm run dev
# o
npm start
```

Aplicación: `http://localhost:3000`

## Backup SQL (entrega TPI)

En la raíz del proyecto se incluye `fotaza_backup.sql`, con estructura y datos de prueba.

Restauración:

```bash
createdb fotaza
psql -d fotaza -f fotaza_backup.sql
```

> Si restaurás desde el backup SQL, no es necesario ejecutar `npm run db:init` salvo que quieras resincronizar con Sequelize.

## Usuarios de prueba

| Rol | Usuario | Email | Contraseña | Uso sugerido |
|---|---|---|---|---|
| Validador | `admin_fotaza` | `admin@fotaza.com` | `admin123` | Dashboard `/moderation` |
| Usuario | `sofia_fotos` | `usuario1@fotaza.com` | `usuario123` | Feed, publicaciones propias, notificaciones, favoritos, mensajes |
| Usuario | `martin_lens` | `usuario2@fotaza.com` | `usuario123` | Comentar, valorar, denunciar, seguir |
| Usuario | `luna_click` | `usuario3@fotaza.com` | `usuario123` | Comentar, valorar, denunciar |
| Usuario | `camila_lente` | `camila@fotaza.com` | `camila123` | Marca de agua/licencia, denunciar comentario |
| Usuario | `nico_noche` | `nico@fotaza.com` | `nico1234` | “Me interesa”, mensajes, feed siguiendo |
| Usuario inactivo | `usuario_inactivo` | `inactivo@fotaza.com` | `inactivo123` | Ejemplo de cuenta inhabilitada por 3 publicaciones bloqueadas |

> Los usuarios anónimos pueden ver `/feed`, `/profile/:username` y el detalle de publicaciones activas sin iniciar sesión. Las interacciones requieren login.

## Datos de prueba incluidos por flujo TPI

| Faceta | Datos listos para mostrar |
|---|---|
| Auth/roles | Usuario validador + usuarios registrados (tabla de arriba). |
| Publicaciones multi-imagen y tags | 12 publicaciones, 15 imágenes, 10 tags. Ejemplo multi-imagen: `Atardecer en la montaña`, `Noche en la ciudad`. |
| Licencia / marca de agua | Imágenes con `licence=true` (`seed/mountain1`, `seed/watermark1`, `seed/night1`). |
| Comentarios | Comentarios reales en varias publicaciones. `Retrato urbano` tiene `active_comments=false` para mostrar cierre de comentarios. |
| Denuncia de comentarios | `Comentario denunciado por spam.` en `Paisaje con marca de agua`, con 2 denuncias pendientes. El autor de esa publicación (`camila_lente`) puede ver/borrar en `/publication/8/comment-reports`. |
| Valoración por imagen | Ratings de varios usuarios/a imagen, sin auto-voto y sin duplicados. Ej: `seed/mountain1` tiene 2 votos. |
| Denuncia de publicación | `Fauna silvestre` tiene 4 denuncias pendientes y está `under_review`. `Arquitectura moderna` tiene 1 denuncia pendiente. |
| Moderación | Login con `admin_fotaza` y abrir `/moderation`: aparece `Fauna silvestre` (4 denuncias). Desestimar o dar de baja. |
| Inhabilitación por 3 bajas | `usuario_inactivo` tiene 3 publicaciones `blocked` y `active=false`. |
| Favoritos / colecciones | Favoritos privados para varios usuarios; colección privada `Inspiración urbana` de `sofia_fotos` con publicaciones. |
| Siguiendo | `sofia_fotos` sigue a `martin_lens` y `nico_noche`; abrir `/following` con `sofia_fotos` para ver el feed filtrado. |
| Notificaciones | `/notifications` de `sofia_fotos` tiene ejemplos de `new_follower`, `new_comment`, `new_rating` e `image_interest`. |
| Mensajería / “Me interesa” | Conversaciones de `nico_noche` con `sofia_fotos`, y de `martin_lens` con `camila_lente`. Abrir `/messages`. |
| Búsqueda combinable | `/feed?search=montaña&tag=Naturaleza&license=with&author=sofia` y combinaciones parciales. |

### Guion rápido de demostración

1. Entrar anónimo a `/feed` y detalle de publicación (solo lectura).
2. Login con `sofia_fotos`.
3. Ver `/following`, `/collections`, `/notifications`, `/messages`.
4. En `/feed` combinar filtros: autor `sofia`, tag `Naturaleza`, licencia `Con licencia`.
5. Abrir `Atardecer en la montaña`: comentar, valorar imagen, guardar en favoritos, “Me interesa”.
6. Login con `camila_lente`, abrir `/publication/8/comment-reports` para ver denuncias de comentario.
7. Login con `admin_fotaza`, abrir `/moderation`: revisar `Fauna silvestre` (4 denuncias) y desestimar/dar de baja.

## Despliegue en servidor real

La consigna requiere un servidor real en Internet. Para desplegar:

1. Subir el repositorio a GitHub con historial de commits representativo.
2. Crear una base PostgreSQL administrada (Render, Railway, Neon, Supabase, etc.).
3. Configurar variables de entorno en el servicio de hosting (Render/Railway/Fly.io).
4. Ejecutar inicialización de BD (`npm run db:init`) o restaurar `fotaza_backup.sql`.
5. Comando de inicio: `npm start`.

> **Estado de despliegue**: no realizado desde este entorno local. Completar con la URL pública final antes de la entrega.

## Informe breve: problema encarado y solución

### Problema
Construir una plataforma de comunidad fotográfica que cubra publicación, interacción social, moderación, notificaciones, mensajería y colecciones, manteniendo consistencia de permisos y reglas de negocio (no auto-voto, una valoración por usuario/imagen, denuncias, cierre de comentarios, visibilidad de favoritos, etc.).

### Solución
Se implementó una arquitectura MVC con Express y vistas Pug server-side. Sequelize modela entidades y relaciones (usuarios, roles, publicaciones, imágenes, tags, comentarios, valoraciones, denuncias, notificaciones, mensajes, colecciones y follows). Las reglas críticas se validan en controladores y consultas transaccionales donde corresponde. Se agregó moderación con cola para validador, notificaciones por eventos relevantes, mensajería privada para interés de compra, colecciones privadas/favoritos sin duplicados y búsqueda combinable por múltiples filtros.

### Dificultades y resoluciones
- **Búsqueda combinable**: se resolvió componiendo filtros dinámicos con Sequelize (`Op.and`, `Op.or`, `iLike`) e includes condicionales para autor, etiquetas y licencia.
- **Separación “Me interesa” vs “Favoritos”**: se dividió en dos acciones distintas; “Me interesa” genera notificación/mensaje y “Guardar” gestiona colección privada de favoritos.
- **Moderación y estados**: se centralizó el conteo de denuncias pendientes y el cambio a `under_review`; el validador puede desestimar o dar de baja, con inhabilitación automática al alcanzar 3 publicaciones bloqueadas del mismo autor.
- **Migraciones de enums en Postgres**: `sequelize.sync({ alter: true })` puede no actualizar enums existentes automáticamente; ante cambios de enum en una DB previa, se recomienda restaurar desde `fotaza_backup.sql` o aplicar migración SQL manual.

## Estructura del proyecto

```text
Fotaza2-prod/
├── controllers/      # Lógica de negocio
├── helpers/          # Utilidades (Cloudinary, notificaciones)
├── middleware/       # Auth/upload middlewares
├── models/           # Modelos Sequelize y asociaciones
├── public/           # CSS/JS/estáticos
├── routes/           # Rutas Express
├── views/            # Vistas Pug
├── seeders/          # Seed de datos de prueba
├── fotaza_backup.sql # Backup SQL (estructura + datos)
├── app.js            # Entrada de la app
└── README.md
```

## Notas de cumplimiento TPI

- Renderizado server-side con Pug; no se usan frameworks SPA.
- El backup SQL requerido está en la raíz: `fotaza_backup.sql`.
- Las denuncias se gestionan a nivel publicación (simplificación pragmática documentada); el umbral de revisión se activa con 4+ denuncias pendientes.
- Para entrega final, falta adjuntar URL de despliegue real y asegurar historial Git público con commits representativos.
