import { User, Publication, Image, Rating } from '../models/index.js';
import sequelize from '../models/config.js';
import { notifyUser } from '../helpers/notifications.js';
import { parsePositiveInt } from '../helpers/validations.js';

function getSafeBackUrl(req, fallback = '/feed') {
  const ref = req.get('Referrer');
  if (!ref) return fallback;
  try {
    const parsed = new URL(ref, `${req.protocol}://${req.get('host')}`);
    if (parsed.host === req.get('host')) {
      return parsed.pathname + parsed.search;
    }
  } catch {
    return fallback;
  }
  return fallback;
}

// ─────────────────────────────────────────────────────────────────────────────
// HELPER INTERNO: calcula promedio de ratings para el perfil
// ─────────────────────────────────────────────────────────────────────────────
function calcularPromedio(images) {
  if (!images || images.length === 0) return { promedio: '0.0', totalVotos: 0 };
  let suma = 0, total = 0;
  images.forEach(img => {
    if (Array.isArray(img.ratings)) {
      img.ratings.forEach(r => { total++; suma += Number(r.score) || 0; });
    }
  });
  return { promedio: total > 0 ? (suma / total).toFixed(1) : '0.0', totalVotos: total };
}

// ─────────────────────────────────────────────────────────────────────────────
// PROFILE: Vista del perfil público de un fotógrafo
// Ruta: GET /profile/:username
// ─────────────────────────────────────────────────────────────────────────────
export const getProfile = async (req, res) => {
  try {
    const { username }  = req.params;
    const currentUser   = req.session?.user || null;

    // Cargar el usuario del perfil con sus contadores M:N de seguidores/seguidos
    const profileUser = await User.findOne({
      where: { username },
      include: [
        { model: User, as: 'followers', attributes: ['id'] },
        { model: User, as: 'following', attributes: ['id'] }
      ]
    });

    if (!profileUser) {
      return res.status(404).render('404', { message: 'El fotógrafo que buscás no existe.' });
    }

    // Publicaciones activas del perfil con imágenes y ratings
    const publications = await Publication.findAll({
      where:   { user_id: profileUser.id, status: 'active' },
      include: [
        {
          model:   Image,
          as:      'images',
          include: [{ model: Rating, as: 'ratings', required: false }]
        }
      ],
      order: [['id', 'DESC']]
    });

    // ¿El usuario logueado ya sigue a este perfil?
    let isFollowing = false;
    if (currentUser && currentUser.id !== profileUser.id) {
      const me = await User.findByPk(currentUser.id);
      if (me) isFollowing = await me.hasFollowing(profileUser.id);
    }

    const profileJson = profileUser.toJSON();
    const followersCount = profileJson.followers ? profileJson.followers.length : 0;
    const followingCount = profileJson.following ? profileJson.following.length : 0;

    // Los anónimos no ven publicaciones que tengan imágenes con licencia.
    const visiblePublications = currentUser
      ? publications
      : publications.filter(pub => !(pub.images || []).some(img => img.licence === true));

    // Enriquecer publicaciones con promedios calculados
    const processedPubs = visiblePublications.map(pub => {
      const pubJson = pub.toJSON();
      const { promedio, totalVotos } = calcularPromedio(pubJson.images);
      return { ...pubJson, promedio, totalVotos };
    });

    res.render('profile', {
      profileUser:    profileJson,
      publications:   processedPubs,
      isFollowing,
      currentUser,
      followersCount,
      followingCount
    });

  } catch (error) {
    console.error('[-] Error al cargar el perfil:', error);
    res.status(500).send('Error interno del servidor.');
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// TOGGLE FOLLOW: Sigue o deja de seguir a un usuario (M:N)
// Ruta: POST /follow/:userId
// Responde con JSON { isFollowing, followersCount } si la petición es AJAX
// (header X-Requested-With: XMLHttpRequest). Si no, redirige con res.redirect('back').
// ─────────────────────────────────────────────────────────────────────────────
export const toggleFollow = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const targetUserId  = parsePositiveInt(req.params.userId);
    const currentUserId = req.session?.user?.id;
    const isAjax        = req.headers['x-requested-with'] === 'XMLHttpRequest';

    if (!targetUserId) {
      await t.rollback();
      if (isAjax) return res.status(400).json({ error: 'ID de usuario inválido.' });
      return res.status(400).send('ID de usuario inválido.');
    }

    if (!currentUserId) {
      await t.rollback();
      if (isAjax) return res.status(401).json({ error: 'Sesión requerida.' });
      return res.status(401).send('Debés iniciar sesión para seguir fotógrafos.');
    }

    // REGLA TPI: No puede seguirse a sí mismo
    if (currentUserId === targetUserId) {
      await t.rollback();
      if (isAjax) return res.status(400).json({ error: 'No podés seguirte a vos mismo.' });
      return res.status(400).send('No podés seguirte a vos mismo.');
    }

    const [me, targetUser] = await Promise.all([
      User.findByPk(currentUserId),
      User.findByPk(targetUserId)
    ]);

    if (!me) {
      await t.rollback();
      if (isAjax) return res.status(401).json({ error: 'Sesión inválida.' });
      return res.status(401).send('Tu sesión es inválida. Volvé a iniciar sesión.');
    }

    if (!targetUser) {
      await t.rollback();
      if (isAjax) return res.status(404).json({ error: 'Usuario no encontrado.' });
      return res.status(404).send('El fotógrafo que intentás seguir no existe.');
    }

    // Sequelize provee has/add/remove automáticamente para relaciones M:N
    const isFollowing = await me.hasFollowing(targetUserId);

    if (isFollowing) {
      await me.removeFollowing(targetUserId, { transaction: t });
      console.log(`[+] ID ${currentUserId} dejó de seguir a ID ${targetUserId}`);
    } else {
      await me.addFollowing(targetUserId, { transaction: t });
      console.log(`[+] ID ${currentUserId} ahora sigue a ID ${targetUserId}`);
    }

    await t.commit();

    if (!isFollowing) {
      await notifyUser({
        userId: targetUserId,
        actorId: currentUserId,
        actorUsername: req.session?.user?.username,
        type: 'new_follower',
        referenceId: currentUserId,
      });
    }

    if (isAjax) {
      // Para el contador actualizado: recargamos los seguidores del targetUser
      const updatedTarget = await User.findByPk(targetUserId, {
        include: [{ model: User, as: 'followers', attributes: ['id'] }]
      });
      const followersCount = updatedTarget?.followers?.length ?? 0;

      return res.json({
        isFollowing:   !isFollowing,   // el nuevo estado tras el toggle
        followersCount
      });
    }

    // Fallback para peticiones normales (sin AJAX)
    res.redirect(getSafeBackUrl(req));

  } catch (error) {
    if (!t.finished) await t.rollback();
    console.error('[-] Error en el sistema de seguidores:', error);
    const isAjax = req.headers['x-requested-with'] === 'XMLHttpRequest';
    if (isAjax) return res.status(500).json({ error: 'Error interno.' });
    res.status(500).send('Error interno al procesar el seguimiento.');
  }
};