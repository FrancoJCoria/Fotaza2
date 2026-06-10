# 📸 Fotaza 2
 
Fotaza 2 es una aplicación web de comunidad fotográfica que permite a los usuarios **almacenar, compartir, buscar y vender fotografías** en línea. Los usuarios registrados pueden publicar imágenes, comentarlas, valorarlas, seguir a otros fotógrafos y gestionar colecciones personales. Incluye un sistema de moderación de contenidos con denuncias, un validador de contenidos y mensajería privada para la compraventa de imágenes.
 
---
 
## 🛠️ Tecnologías utilizadas
 
| Tecnología |
|---|
| Node.js |
| Express 5 |
| Pug (server-side rendering) |
| Sequelize 6 |
| PostgreSQL |
| express-session + bcrypt |
| CSS |
| dotenv |
 
---
 
 
## 🚀 Pasos para correr el proyecto localmente
 
### 1. Clonar el repositorio
 
```bash
git clone https://github.com/FrancoJCoria/Fotaza2.git
cd Fotaza2
```
 
### 2. Instalar las dependencias
 
```bash
npm install
```
 
### 3. Configurar las variables de entorno

Crea tu `.env` con tus credenciales de PostgreSQL guiandote con el .env.example:
 
```env
PORT=3000
DB_USER=postgres
DB_PASSWORD=tu_contraseña_de_bd
DB_NAME=nombre_de_bd
DB_HOST=127.0.0.1
```
 
> ⚠️ Asegurate de que la base de datos indicada en `DB_NAME` exista.
 
Para crear la base de datos podés ejecutar en psql:
```sql
CREATE DATABASE nombre_de_bd;
```
 
### 4. Inicializar la base de datos
 
Este comando crea todas las tablas y carga los datos de prueba necesarios:
 
```bash
npm run db:init
```
 
### 5. Iniciar la aplicación
 
```bash
npm run dev
```
 
La aplicación quedará disponible en: **http://localhost:3000**
 
---
 
> **Resumen de comandos:**
> ```
> git clone https://github.com/FrancoJCoria/Fotaza2.git
> cd Fotaza2
> npm install
> cp .env.example .env     # Luego editá el .env con tus datos
> npm run db:init
> npm start
> ```
 
---
 
## 👤 Usuarios de prueba
 
Una vez inicializada la base de datos con `npm run db:init`, estarán disponibles los siguientes usuarios de prueba para cada rol del sistema:
 
| Rol | Email | Contraseña |
|---|---|---|
| Administrador / Validador de contenidos | admin@fotaza.com | admin123 |
| Usuario registrado 1 | usuario1@fotaza.com | usuario123 |
| Usuario registrado 2 | usuario2@fotaza.com | usuario123 |
| Usuario registrado 3 | usuario3@fotaza.com | usuario123 |
 
> Los usuarios anónimos (sin registrar) pueden navegar y ver las imágenes públicas sin necesidad de iniciar sesión.
 
---
 
## 📁 Estructura del proyecto
 
```
Fotaza2/
├── controllers/      # Lógica de negocio por módulo
├── helpers/          # Funciones auxiliares reutilizables
├── middleware/       # Middlewares de autenticación y autorización
├── models/           # Modelos Sequelize (entidades de la BD)
├── public/           # Archivos estáticos (CSS, JS, imágenes)
├── routes/           # Definición de rutas Express
├── views/            # Plantillas Pug (vistas del servidor)
├── seeders/          # Script de inicialización de la BD
├── app.js            # Punto de entrada de la aplicación
├── .env.example      # Plantilla de variables de entorno
└── package.json      # Dependencias y scripts del proyecto
```
 
---
 
## 📋 Informe de desarrollo — Problemas encontrados y soluciones
 
### 1. Gestión de sesiones y autenticación
**Problema:** Al implementar el sistema de autenticación con `express-session`, las sesiones no persistían correctamente al reiniciar el servidor en desarrollo.  
**Solución:** Se configuró una `SESSION_SECRET` robusta en las variables de entorno y se ajustaron las opciones `resave: false` y `saveUninitialized: false` para optimizar el comportamiento de las sesiones.
 
### 2. Relaciones entre modelos en Sequelize
**Problema:** Al definir las asociaciones entre modelos (publicaciones, imágenes, etiquetas, usuarios), surgieron errores de referencias circulares y de carga de modelos en el orden incorrecto.  
**Solución:** Se centralizó la definición de todas las asociaciones en un único archivo de inicialización del ORM, garantizando que los modelos se carguen antes de establecer sus relaciones.
 
### 3. Sistema de denuncias y moderación
**Problema:** Implementar la lógica de que una publicación pase al validador recién cuando supera 3 denuncias de usuarios distintos requirió validaciones tanto a nivel de base de datos como de negocio.  
**Solución:** Se añadió una restricción `UNIQUE` compuesta por `(usuario_id, publicacion_id)` en la tabla de denuncias para evitar denuncias duplicadas, y se implementó un contador en el modelo que dispara el cambio de estado al superar el umbral.
 
### 4. Subida y almacenamiento de imágenes
**Problema:** Manejar la subida de múltiples imágenes por publicación y almacenarlas correctamente en el servidor presentó desafíos en cuanto a nombrado de archivos y rutas relativas.  
**Solución:** Se implementó un middleware de manejo de archivos que genera nombres únicos con timestamp para evitar colisiones, guardando las imágenes en la carpeta `public/uploads` y almacenando la ruta relativa en la base de datos.
 
### 5. Motor de búsqueda con filtros combinados
**Problema:** Construir consultas SQL dinámicas que soporten múltiples filtros opcionales combinados (título, etiquetas, usuario, licencia, etc.) de forma limpia fue complejo usando el ORM.  
**Solución:** Se utilizaron las cláusulas `Op.and` y `Op.or` de Sequelize junto con construcción condicional del objeto `where`, armando la consulta de forma programática según los filtros activos.
 
### 6. Despliegue en producción con PostgreSQL
**Problema:** La migración del entorno local (con variables de entorno locales) al servidor de producción generó errores de conexión a la base de datos por diferencias en la configuración de SSL.  
**Solución:** Se configuró el parámetro `ssl: { rejectUnauthorized: false }` en la instancia de Sequelize de forma condicional según el entorno (`NODE_ENV`), aplicándolo únicamente en producción.