//Importaciones
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sequelize from './config/database.js';
import User from './models/User.js';
//Configuracion de rutas
const __dirname = path.dirname(new URL(import.meta.url).pathname);

const app = express();
const port = 3000;

app.set("views", path.join(__dirname, "views"));
app.set("view engine", "pug");

//Middlewares nativos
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


