//Importaciones
import express from 'express';
import session from 'express-session';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sequelize from './models/config.js';
import authRouter from './routes/auth.js';
import publicationsRouter from './routes/publications.js';
import webRouter from './routes/web.js';
import {User, Tag, Rating, Publication, PublicationReport, Notification, Message, Image, CommentReport, Comment, Collection, Role} from './models/index.js';
import { connectDatabase} from './models/index.js';

//Configuracion de rutas
const __dirname = import.meta.dirname;

const app = express();
const PORT = process.env.PORT;

//Motor de plantillas
app.set("views", path.join(__dirname, "views"));
app.set("view engine", "pug");

//Middlewares 
app.use(express.static('public'));
app.use(session({
  secret: process.env.SESSION_KEY,
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: false, // produccion cambiar a true
    maxAge: 24 * 60 * 60 * 1000, // 24h
    httpOnly: true,
    sameSite: 'lax', 
  },
}));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());
app.use((req, res, next)=>{
  res.locals.currentPath = req.path;
  next()
});
app.use(express.urlencoded({ extended: true }));





app.get("/", (req,res) => {
  res.render('auth/login');
 });

 app.use('/auth', authRouter);
 app.use('/publications', publicationsRouter);
 app.use('/',webRouter);



//Conexion a BD
connectDatabase()
  .then(() => {
    app.listen(PORT, (err) => {
      if(err) {
        console.error('[+] Error al iniciar el servidor:', err);
        return;
      }
      console.log(`[+] Servidor escuchando en el puerto ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('[+] Error sincronizando con bd:', err)
  })


