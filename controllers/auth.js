// controllers/auth.js
import User from "../models/User.js"; // Importación por defecto (Sin llaves)
import { validateSignupData } from "../helpers/validations.js"; // Importación nombrada (Con llaves)
import bcrypt from 'bcrypt';

// Muestra el formulario de Login
export async function loginForm(req, res) {
  res.render('auth/login');
}

// Procesa el inicio de sesión
export const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        // 1. Validar que no mande campos vacíos
        if (!email.trim() || !password.trim()) {
            return res.render('auth/login', { 
                error: 'Por favor, ingresá tu correo y contraseña.' 
            });
        }

        // 2. Buscar al usuario en la Base de Datos (Acá Sequelize ejecuta el SELECT que viste)
        const user = await User.findOne({ where: { email: email } });

        // 3. SI NO EXISTE EL USUARIO: mandamos error a la tarjeta hueso
        if (!user) {
            return res.render('auth/login', { 
                error: 'El correo electrónico no está registrado.',
                email: email // Le devolvemos el email para que no lo tenga que tipear de nuevo
            });
        }

        const passwordCorrecta = await bcrypt.compare(password, user.password);
        if (!passwordCorrecta) { 
            return res.render('auth/login', { 
                error: 'La contraseña es incorrecta.',
                email: email
            });
        }

        // Guardamos solo los campos seguros en sesión (nunca el password)
        req.session.user = {
            id: user.id,
            username: user.username,
            name: user.name
        };
        res.redirect('/feed');

    } catch (err) {
        console.error("Error en el login:", err);
        res.render('auth/login', { error: 'Ocurrió un error inesperado en el servidor.' });
    }
};

// Muestra el formulario de Registro
export async function signupForm(req, res) {
  res.render('auth/signup');
}

// Procesa el registro de un nuevo usuario
export const signup = async (req, res) => {
    try {
        // 1. Extraemos los campos que viajan desde el formulario de registro (.pug)
        const { name, username, email, password } = req.body;

        // 2. Validación básica: que ningún campo venga vacío
        if (!name.trim() || !username.trim() || !email.trim() || !password.trim()) {
            return res.render('auth/signup', { 
                error: 'Todos los campos son obligatorios para registrarse.' 
            });
        }

        // 3. Validación de base de datos: ¿El email ya está registrado?
        const emailExiste = await User.findOne({ where: { email: email } });
        if (emailExiste) {
            return res.render('auth/signup', { 
                error: 'El correo electrónico ya se encuentra registrado.',
                // Devolvemos los datos para que no tenga que reescribir todo
                name, username, email 
            });
        }

        // 4. Validación extra: ¿El username ya está en uso?
        const usernameExiste = await User.findOne({ where: { username: username } });
        if (usernameExiste) {
            return res.render('auth/signup', { 
                error: 'El nombre de usuario ya está en uso.',
                name, username, email
            });
        }

        // 5. SI PASA LAS VALIDACIONES: Guardamos el usuario en la base de datos
        // Usamos el método .create() de Sequelize, pasándole las columnas correspondientes
        await User.create({
            name: name,
            username: username,
            email: email,
            password: password,
            active: true
        });

        // 6. TODO OK: Lo redirigimos a la pantalla de login para que ingrese con sus nuevos datos
        res.redirect('/auth/login');

    } catch (err) {
        console.error("Error en el registro:", err);
        res.render('auth/signup', { error: 'Ocurrió un error al intentar crear la cuenta.' });
    }

  }

// Cierra la sesión del usuario
export async function logout(req, res) {
  if (req.session) {
    req.session.destroy(() => {
      return res.redirect('/auth/login');
    });
  } else {
    return res.redirect('/auth/login');
  }
}