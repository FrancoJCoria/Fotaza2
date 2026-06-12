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
npm start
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

| Rol | Usuario | Email | Contraseña |
|---|---|---|---|
| `validador` (moderador de contenido) | `admin_fotaza` | admin@fotaza.com | admin123 |
| `user` (usuario registrado) | `sofia_fotos` | usuario1@fotaza.com | usuario123 |
| `user` (usuario registrado) | `martin_lens` | usuario2@fotaza.com | usuario123 |
| `user` (usuario registrado) | `luna_click` | usuario3@fotaza.com | usuario123 |

> Los usuarios anónimos (sin registrar) pueden navegar y ver las imágenes públicas sin necesidad de iniciar sesión.

### 📦 Datos de ejemplo incluidos

El seed también carga los siguientes datos para facilitar las pruebas:

- **8 tags** de categorías fotográficas (Paisajes, Arquitectura, Naturaleza, Retratos, Nocturna, Urbano, Animales, Macro)
- **7 publicaciones** con imágenes de ejemplo, distribuidas entre los 3 usuarios regulares
- **7 comentarios** en distintas publicaciones
- Una publicación en estado `under_review` para probar el flujo de moderación del validador
 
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
 
### Motor de búsqueda con filtros combinados
**Problema:** Construir consultas SQL dinámicas que soporten múltiples filtros opcionales combinados (título, etiquetas, usuario, licencia, etc.) de forma limpia fue complejo usando el ORM.  
**Solución:** Se utilizaron las cláusulas `Op.and` y `Op.or` de Sequelize junto con el condicional del objeto `where`.
