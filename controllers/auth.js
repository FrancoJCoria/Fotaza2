import { User } from "../models/User.js";
import { validateSignupData } from "../helpers/validations.js";

//Muestra el formulario de Login
export async function loginForm(req, res) {
  res.render('auth/login');
}

//Procesa el inicio de sesión
export async function login(req, res) {
  const mail = req.body.email?.trim();
  const pass = req.body.password?.trim();

  //Validación básica de campos vacíos para el login
  if (!mail || !pass) {
    return res.status(400).render('auth/login', {
      alert: { status: "error", text: "Complete todos los campos" },
      formValues: req.body
    });
  }

  try {
    //Buscar si el usuario existe por su email
    const user = await User.findOne({ where: { email: mail } });

    // Si no existe o la contraseña no coincide (usando el método del modelo)
    if (!user || !(await user.validatePassword(pass))) {
      return res.status(400).render('auth/login', {
        alert: { status: "error", text: "Usuario o contraseña incorrecta." },
        formValues: req.body
      });
    }

    //Si está todo bien, guardamos el id en la sesión y redirigimos
    req.session.user = { id: user.id };

    //Redirección al Home de la app (ajustado a las publicaciones de Fotaza)
    return res.redirect('/home');

  } catch (error) {
    console.error('[!] Error en login: ', error);
    return res.status(500).render('auth/login', {
      alert: { status: "error", text: "Hubo un error al iniciar sesión" },
      formValues: req.body
    });
  }
}

//Muestra el formulario de Registro
export async function signupForm(req, res) {
  res.render('auth/signup');
}

//Procesa el registro de un nuevo usuario
export async function signup(req, res) {
  try {
    //Ejecutamos las validaciones de texto de validations.js de un solo golpe
    const errorFormulario = validateSignupData(req.body);
    if (errorFormulario) {
      return res.status(400).render('auth/signup', {
        alert: { status: "error", text: errorFormulario },
        formValues: req.body
      });
    }

    const mail = req.body.email.trim();

    //Verificar si el email ya está registrado en la base de datos
    const userExists = await User.findOne({ where: { email: mail } });
    if (userExists) {
      return res.status(400).render('auth/signup', {
        alert: { status: "error", text: "El correo electrónico ya está registrado." },
        formValues: req.body
      });
    }

    //Crear el usuario en la BD. 
    await User.create({
      firstName: req.body.nombre.trim(),
      lastName: req.body.apellido.trim(),
      email: mail,
      password: req.body.password.trim()
    });

    //Si todo salió bien, lo mandamos al login para que ingrese
    return res.redirect('/auth/login');

  } catch (error) {
    console.error('[!] Error en signup: ', error);
    return res.status(500).render('auth/signup', {
      alert: { status: "error", text: "Hubo un error al crear el usuario" },
      formValues: req.body
    });
  }
}

//Cierra la sesión del usuario
export async function logout(req, res) {
  if (req.session) {
    req.session.destroy(() => {
      return res.redirect('/auth/login');
    });
  } else {
    return res.redirect('/auth/login');
  }
}