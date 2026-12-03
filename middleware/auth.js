import { User, Role } from '../models/index.js';

async function loadActiveUser(userId) {
  const user = await User.findByPk(userId, {
    attributes: ['id', 'username', 'name', 'email', 'active'],
    include: [{ model: Role, attributes: ['nombre'] }]
  });

  if (!user || !user.active) return null;

  return {
    id: user.id,
    username: user.username,
    name: user.name,
    email: user.email,
    role: user.Role?.nombre || 'user'
  };
}

/**
 * Sincroniza res.locals.currentUser (y el rol en req.session.user) en todas las
 * rutas cuando existe sesión activa, incluyendo vistas públicas como /feed.
 */
export async function syncSessionUser(req, res, next) {
  res.locals.currentPath = req.path;
  const sessionUser = req.session?.user;

  if (!sessionUser || !sessionUser.id) {
    res.locals.currentUser = null;
    return next();
  }

  try {
    const authUser = await loadActiveUser(sessionUser.id);
    if (!authUser) {
      delete req.session.user;
      req.session.destroy(() => {});
      res.locals.currentUser = null;
      return next();
    }

    req.authUser = authUser;
    res.locals.currentUser = authUser;
    req.session.user = {
      id: authUser.id,
      username: authUser.username,
      name: authUser.name,
      role: authUser.role
    };

    next();
  } catch (error) {
    console.error('[!] Error al sincronizar sesión:', error);
    res.locals.currentUser = null;
    next(error);
  }
}

/**
 * Middleware de autenticación.
 * Verifica que exista una sesión activa. Si no, redirige al login.
 */
export async function authMiddleware(req, res, next) {
  const sessionUser = req.session?.user;

  if (!sessionUser || !sessionUser.id) {
    return res.redirect('/auth/login');
  }

  try {
    const authUser = req.authUser || await loadActiveUser(sessionUser.id);

    if (!authUser) {
      delete req.session.user;
      req.session.destroy(() => {});
      return res.redirect('/auth/login');
    }

    req.authUser = authUser;
    res.locals.currentUser = authUser;
    req.session.user = {
      id: authUser.id,
      username: authUser.username,
      name: authUser.name,
      role: authUser.role
    };

    next();
  } catch (error) {
    console.error('[!] Error en authMiddleware:', error);
    res.status(500).send('Error interno de autenticación.');
  }
}

/**
 * Middleware de autorización para rutas exclusivas del rol validador.
 */
export function validatorMiddleware(req, res, next) {
  const role = req.authUser?.role || res.locals.currentUser?.role;
  if (role !== 'validador') {
    const isAjax = req.headers['x-requested-with'] === 'XMLHttpRequest';
    if (isAjax) return res.status(403).json({ error: 'Acceso denegado: se requiere rol validador.' });
    return res.status(403).render('403', {
      message: 'Acceso denegado: esta sección es exclusiva para usuarios con rol validador.'
    });
  }
  next();
}