// controllers/auth.js
import User from "../models/User.js"; // Importación por defecto (Sin llaves)
import Role from "../models/Role.js";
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
        const emailNormalizado  = String(email ?? '').trim().toLowerCase();
        const passwordIngresada = String(password ?? '');

        // 1. Validar que no mande campos vacíos
        if (!emailNormalizado || !passwordIngresada.trim()) {
            return res.render('auth/login', { 
                error: 'Por favor, ingresá tu correo y contraseña.' 
            });
        }

        // 2. Buscar al usuario en la Base de Datos (Acá Sequelize ejecuta el SELECT que viste)
        const user = await User.findOne({
            where: { email: emailNormalizado },
            include: [{ model: Role, attributes: ['nombre'] }]
        });

        // 3. SI NO EXISTE EL USUARIO: mandamos error a la tarjeta hueso
        if (!user) {
            return res.render('auth/login', { 
                error: 'El correo electrónico no está registrado.',
                email: emailNormalizado // Le devolvemos el email para que no lo tenga que tipear de nuevo
            });
        }

        const passwordCorrecta = await bcrypt.compare(passwordIngresada, user.password);
        if (!passwordCorrecta) { 
            return res.render('auth/login', { 
                error: 'La contraseña es incorrecta.',
                email: emailNormalizado
            });
        }

        if (!user.active) {
            return res.render('auth/login', {
                error: 'Tu cuenta fue inhabilitada por infringir las normas de la comunidad.',
                email: emailNormalizado
            });
        }

        // Guardamos solo los campos seguros en sesión (nunca el password)
        req.session.user = {
            id: user.id,
            username: user.username,
            name: user.name,
            role: user.Role?.nombre || 'user'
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
        const { name, username, email, password } = req.body || {};

        // 2. Validación centralizada: obligatorios, username, email, contraseña y confirmación
        const validationError = validateSignupData(req.body);
        if (validationError) {
            return res.render('auth/signup', {
                error: validationError,
                name: typeof name === 'string' ? name : '',
                username: typeof username === 'string' ? username : '',
                email: typeof email === 'string' ? email : ''
            });
        }

        const nombreNormalizado   = name.trim();
        const usernameNormalizado = username.trim();
        const emailNormalizado    = email.trim().toLowerCase();
        const passwordNormalizada = password.trim();

        // 3. Validación de base de datos: ¿El email ya está registrado?
        const emailExiste = await User.findOne({ where: { email: emailNormalizado } });
        if (emailExiste) {
            return res.render('auth/signup', { 
                error: 'El correo electrónico ya se encuentra registrado.',
                // Devolvemos los datos para que no tenga que reescribir todo
                name: nombreNormalizado, username: usernameNormalizado, email: emailNormalizado
            });
        }

        // 4. Validación extra: ¿El username ya está en uso?
        const usernameExiste = await User.findOne({ where: { username: usernameNormalizado } });
        if (usernameExiste) {
            return res.render('auth/signup', { 
                error: 'El nombre de usuario ya está en uso.',
                name: nombreNormalizado, username: usernameNormalizado, email: emailNormalizado
            });
        }

        // 5. Todo usuario registrado desde el formulario obtiene el rol "user"
        const [userRole] = await Role.findOrCreate({ where: { nombre: 'user' } });

        // 6. SI PASA LAS VALIDACIONES: Guardamos el usuario en la base de datos
        // El hook beforeSave del modelo User hashea la contraseña automáticamente.
        await User.create({
            name: nombreNormalizado,
            username: usernameNormalizado,
            email: emailNormalizado,
            password: passwordNormalizada,
            active: true,
            roleId: userRole.id
        });

        // 7. TODO OK: Lo redirigimos a la pantalla de login para que ingrese con sus nuevos datos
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