//Importaciones
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sequelize from './config/database.js';
import {User, Tag, Rating, Publication, PublicationReport, Notification, Message, Image, CommentReport, Comment, Collection} from './models/index.js';

//Configuracion de rutas
const __dirname = import.meta.dirname;

const app = express();
const port = 3000;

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
app.use(express.urlencoded({ extended: true }));





app.get("/", () => { });


//Conexion a BD
sequelize.sync({alter:true})
.then(() => {
    //Servidor
    app.listen(port, (error) => {
        if (error) {
            console.error("Error al iniciar servidor: ", error);
            return;

        }

        console.log(`Servidor corriendo en http://localhost:${port}`);
    });
})
.catch((error) => {
    console.error("Error sincronizando con bd: ",error);
})


