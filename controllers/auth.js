// controllers/auth.js
import User from "../models/User.js"; // Importación por defecto (Sin llaves)
import { validateSignupData } from "../helpers/validations.js"; // Importación nombrada (Con llaves)

// Muestra el formulario de Login
export async function loginForm(req, res) {
  res.render('auth/login');
}

// Procesa el inicio de sesión
export async function login(req, res) {
  const mail = req.body.email?.trim();
  const pass = req.body.password?.trim();

  if (!mail || !pass) {
    return res.status(400).render('auth/login', {
      alert: { status: "error", text: "Complete todos los campos" },
      formValues: req.body
    });
  }

  try {
    const user = await User.findOne({ where: { email: mail } });

    // Comparamos usando el método validatePassword implementado en tu modelo User
    if (!user || !(await user.validatePassword(pass))) {
      return res.status(400).render('auth/login', {
        alert: { status: "error", text: "Usuario o contraseña incorrecta." },
        formValues: req.body
      });
    }

    // Almacenamos el ID en la sesión
    req.session.user = { id: user.id };

    return res.redirect('/home');

  } catch (error) {
    console.error('[!] Error en login: ', error);
    return res.status(500).render('auth/login', {
      alert: { status: "error", text: "Hubo un error al iniciar sesión" },
      formValues: req.body
    });
  }
}

// Muestra el formulario de Registro
export async function signupForm(req, res) {
  res.render('auth/signup');
}

// Procesa el registro de un nuevo usuario
export async function signup(req, res) {
  try {
    // 1. Ejecutar el validador que limpiamos en validations.js
    const errorFormulario = validateSignupData(req.body);
    if (errorFormulario) {
      return res.status(400).render('auth/signup', {
        alert: { status: "error", text: errorFormulario },
        formValues: req.body
      });
    }

    const mail = req.body.email.trim();

    // 2. Verificar duplicados en la Base de Datos
    const userExists = await User.findOne({ where: { email: mail } });
    if (userExists) {
      return res.status(400).render('auth/signup', {
        alert: { status: "error", text: "El correo electrónico ya está registrado." },
        formValues: req.body
      });
    }

    // 3. Crear el registro usando las columnas reales de tu BD (name y username)
    await User.create({
      name: req.body.nombre.trim(),
      // Como 'username' es requerido por tu BD y es único, si no viene en el formulario
      // autogeneramos uno utilizando la parte anterior al '@' del email.
      username: req.body.username?.trim() || mail.split('@')[0], 
      email: mail,
      password: req.body.password.trim() // El hook beforeSave se encargará del hash con bcrypt
    });

    return res.redirect('/auth/login');

  } catch (error) {
    console.error('[!] Error en signup: ', error);
    return res.status(500).render('auth/signup', {
      alert: { status: "error", text: "Hubo un error al crear el usuario" },
      formValues: req.body
    });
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