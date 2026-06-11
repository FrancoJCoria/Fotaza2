import { User } from '../models/index.js';

/**
 * Middleware de autenticación.
 * Verifica que exista una sesión activa. Si no, redirige al login.
 * Si existe, recarga el usuario desde la BD e inyecta res.locals.currentUser
 * para que todas las vistas pug tengan acceso al usuario logueado.
 */
export async function authMiddleware(req, res, next) {
  const sessionUser = req.session?.user;

  if (!sessionUser || !sessionUser.id) {
    return res.redirect('/auth/login');
  }

  try {
    const user = await User.findByPk(sessionUser.id, {
      attributes: ['id', 'username', 'name', 'email', 'active']
    });

    if (!user || !user.active) {
      req.session.destroy();
      return res.redirect('/auth/login');
    }

    // Inyectar en res.locals para acceso global en las vistas pug
    res.locals.currentUser = {
      id: user.id,
      username: user.username,
      name: user.name,
      email: user.email
    };

    // También sincronizar en la sesión por si hay datos desactualizados
    req.session.user = {
      id: user.id,
      username: user.username,
      name: user.name
    };

    next();
  } catch (error) {
    console.error('[!] Error en authMiddleware:', error);
    res.status(500).send('Error interno de autenticación.');
  }
}