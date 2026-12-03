// Importaciones
import 'dotenv/config';
import express from 'express';
import session from 'express-session';
import path from 'node:path';
import authRouter from './routes/auth.js';
import publicationRouter from './routes/publication.js';
import webRouter from './routes/web.js';
import notificationRouter from './routes/notification.js';
import messageRouter from './routes/message.js';
import collectionRouter from './routes/collection.js';
import moderationRouter from './routes/moderation.js';
import { connectDatabase } from './models/index.js';

// Configuración de rutas
const __dirname = import.meta.dirname;

const app = express();

// Render (y la mayoría de PaaS) usa un proxy reverso:
// sin esto, req.secure siempre es false y la cookie `secure` nunca se envía
app.set('trust proxy', 1);
const PORT = process.env.PORT || 3000;

// Motor de plantillas Pug
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'pug');

// Archivos estáticos
app.use(express.static(path.join(__dirname, 'public')));

// Parseo de cuerpos de solicitud
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Sesiones en memoria (sin persistencia en BD — simplifica el deploy)
app.use(session({
  secret: process.env.SESSION_KEY || 'fotaza2-secret-fallback',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production', // true en producción (HTTPS via proxy)
    maxAge: 24 * 60 * 60 * 1000, // 24 horas
    httpOnly: true,
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax'
  }
}));

// ─── Middleware global: inyecta currentUser y currentPath en res.locals ────────
// Así todas las vistas Pug (incluidas las no protegidas) tienen acceso a la sesión
app.use((req, res, next) => {
  res.locals.currentPath = req.path;
  res.locals.currentUser = req.session?.user || null;
  next();
});

// ─── Rutas principales ────────────────────────────────────────────────────────
app.get('/', (req, res) => {
  if (req.session?.user) return res.redirect('/feed');
  res.render('auth/login');
});

app.use('/auth', authRouter);
app.use('/publication', publicationRouter);
app.use('/notifications', notificationRouter);
app.use('/messages', messageRouter);
app.use('/collections', collectionRouter);
app.use('/moderation', moderationRouter);
app.use('/', webRouter);

// ─── Conexión a BD e inicio del servidor ──────────────────────────────────────
connectDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`[+] Servidor escuchando en el puerto ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('[+] Error sincronizando con bd:', err);
    process.exit(1);
  });
