import { Publication, Image, User, Tag, Comment, Rating, PublicationReport, CommentReport, Collection, Notification, Message } from '../models/index.js';
import { Op } from 'sequelize';
import sequelize from '../models/config.js';
import { uploadManyToCloudinary } from '../helpers/cloudinary.js';
import { notifyUser } from '../helpers/notifications.js';
import { parsePositiveInt } from '../helpers/validations.js';

// ─────────────────────────────────────────────────────────────────────────────
// RENDER FORM: Formulario de creación
// ─────────────────────────────────────────────────────────────────────────────
export const renderCreateForm = async (_req, res) => {
  try {
    const tags = await Tag.findAll({ order: [['name', 'ASC']] });
    res.render('createPublication', { tags });
  } catch (error) {
    console.error('[-] Error al cargar el formulario de publicación:', error);
    res.status(500).send('Error interno al cargar el formulario.');
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// CREATE: Publicación con múltiples imágenes, Sharp por cada una y Promise.all
// ─────────────────────────────────────────────────────────────────────────────
export const createPublication = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { hasCopyright, tags } = req.body || {};
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';
    const watermarkText = typeof req.body?.watermarkText === 'string' ? req.body.watermarkText.trim() : '';
    const files = req.files;

    if (!files || files.length === 0) {
      await t.rollback();
      return res.status(400).send('Debés seleccionar al menos una imagen para publicar.');
    }

    if (!title) {
      await t.rollback();
      return res.status(400).send('El título de la publicación es obligatorio.');
    }

    if (title.length > 100) {
      await t.rollback();
      return res.status(400).send('El título no puede superar los 100 caracteres.');
    }

    if (description.length > 255) {
      await t.rollback();
      return res.status(400).send('La descripción no puede superar los 255 caracteres.');
    }

    const userId = req.session?.user?.id;
    if (!userId) {
      await t.rollback();
      return res.status(401).send('Debés iniciar sesión para publicar.');
    }

    const isProtected = hasCopyright === 'true';

    const cloudinaryResults = await uploadManyToCloudinary(files, isProtected, watermarkText);

    const newPub = await Publication.create(
      {
        title,
        description: description || null,
        user_id:     userId
      },
      { transaction: t }
    );

    // Etiquetas: el formulario envía uno o varios checkbox con name="tags"
    const tagIds = [].concat(tags || [])
      .map(id => parseInt(id, 10))
      .filter(id => Number.isInteger(id));

    if (tagIds.length > 0) {
      const tagInstances = await Tag.findAll({
        where: { id: tagIds },
        transaction: t
      });
      if (tagInstances.length > 0) {
        await newPub.setTags(tagInstances, { transaction: t });
      }
    }

    const imageRecords = cloudinaryResults.map(result => ({
      url:            result.secure_url,
      public_id:      result.public_id,
      licence:        isProtected,
      publication_id: newPub.id
    }));

    await Image.bulkCreate(imageRecords, { transaction: t });

    await t.commit();
    res.redirect('/feed');

  } catch (error) {
    if (!t.finished) await t.rollback();
    console.error('[-] Error al crear publicación:', error);
    res.status(500).send('Error interno del servidor al procesar la publicación.');
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// FEED: Buscador por título + enriquecimiento per-imagen
// Cada imagen recibe su propio promedio, totalVotos y myScore.
// ─────────────────────────────────────────────────────────────────────────────
export const getFeed = async (req, res) => {
  try {
    const { search, author, tag, license } = req.query;
    const currentUser   = req.session?.user || null;
    const currentUserId = currentUser?.id   || null;
    const searchTrimmed = search ? String(search).trim() : '';
    const authorTrimmed = author ? String(author).trim() : '';
    const tagTrimmed    = tag ? String(tag).trim() : '';
    const licenseFilter = license ? String(license).trim() : '';

    const whereCondition = { status: 'active' };
    const andConditions = [];
    if (searchTrimmed !== '') {
      andConditions.push({
        [Op.or]: [
          { title:       { [Op.iLike]: `%${searchTrimmed}%` } },
          { description: { [Op.iLike]: `%${searchTrimmed}%` } }
        ]
      });
    }
    if (andConditions.length) whereCondition[Op.and] = andConditions;

    const authorInclude = {
      model: User,
      as: 'author',
      attributes: ['id', 'username', 'name'],
      ...(authorTrimmed ? { where: { [Op.or]: [
        { username: { [Op.iLike]: `%${authorTrimmed}%` } },
        { name: { [Op.iLike]: `%${authorTrimmed}%` } }
      ] }, required: true } : {})
    };

    const tagInclude = {
      model: Tag,
      as: 'tags',
      required: !!tagTrimmed,
      ...(tagTrimmed ? { where: { name: { [Op.iLike]: `%${tagTrimmed}%` } } } : {})
    };

    const imageWhere = {};
    if (licenseFilter === 'with') imageWhere.licence = true;
    if (licenseFilter === 'without') imageWhere.licence = false;

    // Consulta principal — ratings embebidos en cada imagen para calcularlos en JS
    const publications = await Publication.findAll({
      where: whereCondition,
      include: [
        {
          model: Image,
          as: 'images',
          required: Object.keys(imageWhere).length > 0,
          where: Object.keys(imageWhere).length > 0 ? imageWhere : undefined,
          include: [{ model: Rating, as: 'ratings', required: false }]
        },
        authorInclude,
        tagInclude,
        {
          model: Comment,
          as: 'comments',
          required: false,
          include: [{ model: User, as: 'author', attributes: ['id', 'username'] }]
        }
      ],
      order: [['id', 'DESC']],
      subQuery: false
    });

    // ── Publicaciones con licencia (solo necesarias para el modo anónimo) ─────
    // Se consulta aparte porque el filtro de búsqueda por licencia recorta las
    // imágenes incluidas, pero un anónimo no debe ver la publicación completa
    // si cualquiera de sus imágenes tiene licencia.
    const licensedPublicationIds = new Set();
    if (!currentUserId && publications.length > 0) {
      const licensedRows = await Image.findAll({
        where: {
          publication_id: { [Op.in]: publications.map(pub => pub.id) },
          licence: true
        },
        attributes: ['publication_id'],
        raw: true
      });
      licensedRows.forEach(row => licensedPublicationIds.add(row.publication_id));
    }

    // ── Publicaciones guardadas por el usuario ────────────────────────────────
    const savedPublicationIds = new Set();
    if (currentUserId) {
      const cols = await Collection.findAll({
        where:   { user_id: currentUserId },
        include: [{ model: Publication, as: 'publications', attributes: ['id'] }]
      });
      cols.forEach(col => col.publications.forEach(p => savedPublicationIds.add(p.id)));
    }

    // ── Usuarios que sigo ─────────────────────────────────────────────────────
    const followingIds = new Set();
    if (currentUserId) {
      const me = await User.findByPk(currentUserId, {
        include: [{ model: User, as: 'following', attributes: ['id'] }]
      });
      if (me?.following) me.following.forEach(u => followingIds.add(u.id));
    }

    // ── Mis ratings indexados por image_id ────────────────────────────────────
    const myRatingsByImageId = {};
    if (currentUserId) {
      const myRatings = await Rating.findAll({ where: { user_id: currentUserId } });
      myRatings.forEach(r => { myRatingsByImageId[r.image_id] = r.score; });
    }

    // ── Enriquecimiento: cada imagen recibe su propio promedio/votos/myScore ──
    const processedPubs = publications.map(pub => {
      const pubJson           = pub.toJSON();
      const isSaved           = savedPublicationIds.has(pubJson.id);
      const isFollowingAuthor = followingIds.has(pubJson.author?.id);
      const isOwnPublication  = !!(currentUserId && pubJson.author?.id === currentUserId);

      let maxPromedio = 0;
      let maxVotos    = 0;

      const enrichedImages = (pubJson.images || []).map(img => {
        // Calcular promedio y total directamente desde los ratings embebidos
        const ratings    = Array.isArray(img.ratings) ? img.ratings : [];
        const totalVotos = ratings.length;
        const promedio   = totalVotos > 0
          ? (ratings.reduce((acc, r) => acc + (Number(r.score) || 0), 0) / totalVotos).toFixed(1)
          : '0.0';
        const myScore    = myRatingsByImageId[img.id] || 0;
        const pNum       = parseFloat(promedio);

        if (pNum > maxPromedio) maxPromedio = pNum;
        if (totalVotos > maxVotos) maxVotos = totalVotos;

        return { ...img, promedio, totalVotos, myScore };
      });

      // Publicación "destacada" si al menos una imagen tiene promedio ≥ 4.0 con ≥ 2 votos
      const esDestacada = maxPromedio >= 4.0 && maxVotos >= 2;

      return {
        ...pubJson,
        images: enrichedImages,
        esDestacada,
        isSaved,
        isFollowingAuthor,
        isOwnPublication
      };
    });

    // Los anónimos solo pueden ver publicaciones sin imágenes con licencia.
    const visiblePubs = currentUserId
      ? processedPubs
      : processedPubs.filter(p => !licensedPublicationIds.has(p.id));

    // Destacadas primero, luego el resto cronológico
    const finalFeed = [
      ...visiblePubs.filter(p => p.esDestacada),
      ...visiblePubs.filter(p => !p.esDestacada)
    ];

    res.render('feed', {
      publications: finalFeed,
      searchQuery:  searchTrimmed,
      authorQuery:  authorTrimmed,
      tagQuery:     tagTrimmed,
      licenseQuery: licenseFilter,
      currentUser
    });

  } catch (error) {
    console.error('[-] Error en el feed:', error);
    res.status(500).send('Error interno del servidor en el feed.');
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// FOLLOWING FEED: publicaciones de usuarios seguidos
// ─────────────────────────────────────────────────────────────────────────────
export const getFollowingFeed = async (req, res) => {
  try {
    const currentUser = req.session?.user || null;
    if (!currentUser) return res.redirect('/auth/login');

    const me = await User.findByPk(currentUser.id, {
      include: [{ model: User, as: 'following', attributes: ['id'] }]
    });
    const followingIds = (me?.following || []).map(u => u.id);

    const publications = followingIds.length === 0 ? [] : await Publication.findAll({
      where: { status: 'active', user_id: { [Op.in]: followingIds } },
      include: [
        { model: Image, as: 'images', include: [{ model: Rating, as: 'ratings', required: false }] },
        { model: User, as: 'author', attributes: ['id', 'username', 'name'] },
        { model: Tag, as: 'tags', required: false },
        { model: Comment, as: 'comments', required: false, include: [{ model: User, as: 'author', attributes: ['id', 'username'] }] }
      ],
      order: [['id', 'DESC']],
      subQuery: false
    });

    // Reuse simple enrichment
    const myRatings = await Rating.findAll({ where: { user_id: currentUser.id } });
    const myRatingsByImageId = {};
    myRatings.forEach(r => { myRatingsByImageId[r.image_id] = r.score; });

    const savedPublicationIds = new Set();
    const cols = await Collection.findAll({
      where: { user_id: currentUser.id },
      include: [{ model: Publication, as: 'publications', attributes: ['id'] }]
    });
    cols.forEach(col => col.publications.forEach(p => savedPublicationIds.add(p.id)));

    const processedPubs = publications.map(pub => {
      const pubJson = pub.toJSON();
      const enrichedImages = (pubJson.images || []).map(img => {
        const ratings = Array.isArray(img.ratings) ? img.ratings : [];
        const totalVotos = ratings.length;
        const promedio = totalVotos > 0 ? (ratings.reduce((a, r) => a + (Number(r.score) || 0), 0) / totalVotos).toFixed(1) : '0.0';
        return { ...img, promedio, totalVotos, myScore: myRatingsByImageId[img.id] || 0 };
      });
      return {
        ...pubJson,
        images: enrichedImages,
        esDestacada: false,
        isSaved: savedPublicationIds.has(pubJson.id),
        isFollowingAuthor: true,
        isOwnPublication: false,
      };
    });

    res.render('feed', {
      publications: processedPubs,
      searchQuery: '',
      currentUser,
      followingView: true,
    });
  } catch (error) {
    console.error('[-] Error en feed siguiendo:', error);
    res.status(500).send('Error interno del servidor.');
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// DETAIL: Detalle completo de una publicación con imágenes enriquecidas
// ─────────────────────────────────────────────────────────────────────────────
export const getPublicationDetail = async (req, res) => {
  try {
    const pubId       = parsePositiveInt(req.params.id);
    const currentUser = req.session?.user || null;

    if (!pubId) {
      return res.status(404).render('404', { message: 'La publicación no existe o fue eliminada.' });
    }

    const publication = await Publication.findByPk(pubId, {
      include: [
        {
          model:   Image,
          as:      'images',
          include: [{ model: Rating, as: 'ratings', required: false }]
        },
        { model: User,    as: 'author',   attributes: ['id', 'username', 'name'] },
        { model: Tag,     as: 'tags' },
        {
          model:   Comment,
          as:      'comments',
          include: [{ model: User, as: 'author', attributes: ['id', 'username'] }]
        }
      ],
      order: [[{ model: Comment, as: 'comments' }, 'id', 'ASC']]
    });

    if (!publication) {
      return res.status(404).send('La publicación no existe o fue eliminada.');
    }

    // Los anónimos no pueden ver publicaciones que tengan imágenes con licencia.
    if (!currentUser && (publication.images || []).some(img => img.licence === true)) {
      return res.status(404).send('La publicación no existe o fue eliminada.');
    }

    // Solo el autor puede ver publicaciones que no estén activas (en revisión, pausadas o bloqueadas)
    if (publication.status !== 'active' && currentUser?.id !== publication.user_id) {
      return res.status(404).send('La publicación no existe o fue eliminada.');
    }

    const pubJson = publication.toJSON();

    // ── Mis ratings indexados por image_id ────────────────────────────────────
    const myRatingsByImageId = {};
    if (currentUser) {
      const myRatings = await Rating.findAll({ where: { user_id: currentUser.id } });
      myRatings.forEach(r => { myRatingsByImageId[r.image_id] = r.score; });
    }

    // ── Enriquecer cada imagen de forma individual e independiente ────────────
    const enrichedImages = (pubJson.images || []).map(img => {
      const ratings    = Array.isArray(img.ratings) ? img.ratings : [];
      const totalVotos = ratings.length;
      const promedio   = totalVotos > 0
        ? (ratings.reduce((acc, r) => acc + (Number(r.score) || 0), 0) / totalVotos).toFixed(1)
        : '0.0';
      const myScore = myRatingsByImageId[img.id] || 0;
      return { ...img, promedio, totalVotos, myScore };
    });

    // Promedio general = promedio de las imágenes que tienen votos
    const imgsConVotos    = enrichedImages.filter(i => i.totalVotos > 0);
    const promedioGeneral = imgsConVotos.length > 0
      ? (imgsConVotos.reduce((s, i) => s + parseFloat(i.promedio), 0) / imgsConVotos.length).toFixed(1)
      : '0.0';
    const totalVotosGeneral = enrichedImages.reduce((s, i) => s + i.totalVotos, 0);

    // ¿El usuario logueado sigue al autor?
    let isFollowingAuthor = false;
    if (currentUser && pubJson.author && currentUser.id !== pubJson.author.id) {
      const me = await User.findByPk(currentUser.id);
      if (me) isFollowingAuthor = await me.hasFollowing(pubJson.author.id);
    }

    res.render('publicationDetail', {
      pub: {
        ...pubJson,
        images:      enrichedImages,
        promedio:    promedioGeneral,
        totalVotos:  totalVotosGeneral,
        isFollowingAuthor
      },
      currentUser
    });

  } catch (error) {
    console.error('[-] Error al cargar el detalle:', error);
    res.status(500).send('Error interno del servidor.');
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// COMMENT: Agrega comentario in-place (redirige a feed o detalle)
// ─────────────────────────────────────────────────────────────────────────────
export const addComment = async (req, res) => {
  try {
    const pubId                   = parsePositiveInt(req.params.id);
    const { content, redirectTo } = req.body || {};
    const cleanContent            = typeof content === 'string' ? content.trim() : '';
    const isAjax = req.headers['x-requested-with'] === 'XMLHttpRequest';

    if (!pubId) {
      if (isAjax) return res.status(400).json({ error: 'ID de publicación inválido.' });
      return res.status(400).send('ID de publicación inválido.');
    }

    if (!cleanContent) {
      if (isAjax) return res.status(400).json({ error: 'El comentario no puede estar vacío.' });
      return res.status(400).send('El comentario no puede estar vacío.');
    }

    if (cleanContent.length > 255) {
      if (isAjax) return res.status(400).json({ error: 'El comentario no puede superar los 255 caracteres.' });
      return res.status(400).send('El comentario no puede superar los 255 caracteres.');
    }

    const userId = req.session?.user?.id;
    if (!userId) {
      if (isAjax) return res.status(401).json({ error: 'Debés iniciar sesión para comentar.' });
      return res.status(401).send('Debés iniciar sesión para comentar.');
    }

    const pub = await Publication.findByPk(pubId, { attributes: ['id', 'active_comments', 'user_id'] });
    if (!pub) {
      if (isAjax) return res.status(404).json({ error: 'Publicación no encontrada.' });
      return res.status(404).send('Publicación no encontrada.');
    }

    if (!pub.active_comments) {
      if (isAjax) return res.status(403).json({ error: 'Los comentarios están deshabilitados en esta publicación.' });
      return res.status(403).send('Los comentarios están deshabilitados en esta publicación.');
    }

    const newComment = await Comment.create({
      content:        cleanContent,
      user_id:        userId,
      publication_id: pubId
    });

    await notifyUser({
      userId: pub.user_id,
      actorId: userId,
      actorUsername: req.session?.user?.username,
      type: 'new_comment',
      referenceId: pub.id,
    });

    if (isAjax) {
      const full = await Comment.findByPk(newComment.id, {
        include: [{ model: User, as: 'author', attributes: ['id', 'username'] }]
      });
      return res.json({
        comment: {
          id:        full.id,
          content:   full.content,
          author:    { id: full.author?.id, username: full.author?.username || 'anónimo' },
          createdAt: full.createdAt
        }
      });
    }

    const dest = redirectTo === 'detail' ? `/publication/${pubId}` : '/feed';
    res.redirect(dest);

  } catch (error) {
    console.error('[-] Error al guardar el comentario:', error);
    const isAjax = req.headers['x-requested-with'] === 'XMLHttpRequest';
    if (isAjax) return res.status(500).json({ error: 'Error interno al procesar el comentario.' });
    res.status(500).send('Error interno al procesar el comentario.');
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// RATE: Valoración 1-5 por imagen individual
// Ruta: POST /publication/image/:imageId/rate
// Reglas del TPI:
//   - El autor NO puede valorar imágenes de su propia publicación.
//   - Cada usuario solo puede valorar cada imagen UNA sola vez (upsert).
//   - Cada imagen es una entidad valorizable totalmente independiente.
// ─────────────────────────────────────────────────────────────────────────────
export const rateImage = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { score, redirectTo } = req.body || {};
    const ratingScore           = parsePositiveInt(score);
    const imageIdInt            = parsePositiveInt(req.params.imageId);
    const isAjax                = req.headers['x-requested-with'] === 'XMLHttpRequest';

    if (!ratingScore || ratingScore < 1 || ratingScore > 5) {
      await t.rollback();
      if (isAjax) return res.status(400).json({ error: 'La valoración debe ser un número entero entre 1 y 5.' });
      return res.status(400).send('La valoración debe ser un número entero entre 1 y 5.');
    }

    if (!imageIdInt) {
      await t.rollback();
      if (isAjax) return res.status(400).json({ error: 'ID de imagen inválido.' });
      return res.status(400).send('ID de imagen inválido.');
    }

    const userId = req.session?.user?.id;
    if (!userId) {
      await t.rollback();
      if (isAjax) return res.status(401).json({ error: 'Debés iniciar sesión para valorar.' });
      return res.status(401).send('Debés iniciar sesión para valorar.');
    }

    // Cargar la imagen con su publicación para verificar autoría
    const image = await Image.findByPk(imageIdInt, {
      include: [{
        model:      Publication,
        as:         'publication',
        attributes: ['id', 'user_id']
      }]
    });

    if (!image || !image.publication) {
      await t.rollback();
      if (isAjax) return res.status(404).json({ error: 'Imagen no encontrada.' });
      return res.status(404).send('Imagen no encontrada.');
    }

    // Regla TPI: el autor de la publicación no puede votar sus propias imágenes
    if (image.publication.user_id === userId) {
      await t.rollback();
      if (isAjax) return res.status(403).json({ error: 'No podés valorar imágenes de tu propia publicación.' });
      return res.status(403).send('No podés valorar imágenes de tu propia publicación.');
    }

    // Upsert: 1 fila por (user_id, image_id) — cada usuario vota cada imagen una sola vez
    const [rating, created] = await Rating.findOrCreate({
      where:       { user_id: userId, image_id: imageIdInt },
      defaults:    { score: ratingScore },
      transaction: t
    });

    if (!created) {
      rating.score = ratingScore;
      await rating.save({ transaction: t });
    }

    await t.commit();

    const pubId = image.publication.id;
    await notifyUser({
      userId: image.publication.user_id,
      actorId: userId,
      actorUsername: req.session?.user?.username,
      type: 'new_rating',
      referenceId: pubId,
    });

    if (isAjax) {
      const allRatings = await Rating.findAll({ where: { image_id: imageIdInt } });
      const totalVotos = allRatings.length;
      const promedio   = totalVotos > 0
        ? (allRatings.reduce((acc, r) => acc + r.score, 0) / totalVotos).toFixed(1)
        : '0.0';
      return res.json({
        score:     ratingScore,
        promedio,
        totalVotos,
        myScore:   ratingScore
      });
    }

    // Redirigir al detalle de la publicación o al feed según corresponda
    const dest  = redirectTo === 'detail' ? `/publication/${pubId}` : '/feed';
    res.redirect(dest);

  } catch (error) {
    if (!t.finished) await t.rollback();
    console.error('[-] Error al guardar la valoración:', error);
    const isAjax = req.headers['x-requested-with'] === 'XMLHttpRequest';
    if (isAjax) return res.status(500).json({ error: 'Error interno al procesar el voto.' });
    res.status(500).send('Error interno al procesar el voto.');
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// INTEREST: "Me interesa" - notifica al autor y habilita mensajería privada
// ─────────────────────────────────────────────────────────────────────────────
export const toggleInterest = async (req, res) => {
  try {
    const pubId = parsePositiveInt(req.params.id);
    if (!pubId) return res.status(400).send('ID de publicación inválido.');

    const userId = req.session?.user?.id;
    if (!userId) return res.status(401).send('Debés iniciar sesión para manifestar interés.');

    const publication = await Publication.findByPk(pubId, {
      include: [{ model: User, as: 'author', attributes: ['id', 'username'] }]
    });
    if (!publication) return res.status(404).send('Publicación no encontrada.');
    if (publication.user_id === userId) return res.status(400).send('No podés manifestar interés en tu propia publicación.');

    await notifyUser({
      userId: publication.user_id,
      actorId: userId,
      actorUsername: req.session?.user?.username,
      type: 'image_interest',
      referenceId: publication.id,
    });

    // Mensaje inicial automático para abrir la conversación
    await Message.create({
      sender_id: userId,
      receiver_id: publication.user_id,
      content: `Hola, me interesa tu publicación "${publication.title}". ¿Podemos hablar sobre la imagen?`.slice(0, 255),
      status: false,
    });

    res.redirect(`/messages/${publication.user_id}`);
  } catch (error) {
    console.error('[-] Error al procesar "me interesa":', error);
    res.status(500).send('Error interno al procesar la acción.');
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// FAVORITE: Toggle guardar/quitar publicación en colección "Favoritos"
// ─────────────────────────────────────────────────────────────────────────────
export const toggleFavorite = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const pubId          = parsePositiveInt(req.params.id);
    const { redirectTo } = req.body || {};

    if (!pubId) {
      await t.rollback();
      return res.status(400).send('ID de publicación inválido.');
    }

    const userId = req.session?.user?.id;
    if (!userId) {
      await t.rollback();
      return res.status(401).send('Debés iniciar sesión para guardar publicaciones.');
    }

    const publication = await Publication.findByPk(pubId);
    if (!publication) {
      await t.rollback();
      return res.status(404).send('Publicación no encontrada.');
    }

    const [favCollection] = await Collection.findOrCreate({
      where:       { user_id: userId, type: 'favorites' },
      defaults:    { title: 'Mis Favoritos', user_id: userId, type: 'favorites', status: 'private' },
      transaction: t
    });

    const alreadySaved = await favCollection.hasPublication(publication, { transaction: t });

    if (alreadySaved) {
      await favCollection.removePublication(publication, { transaction: t });
    } else {
      await favCollection.addPublication(publication, { transaction: t });
    }

    await t.commit();

    const dest = redirectTo === 'detail' ? `/publication/${pubId}` : '/feed';
    res.redirect(dest);

  } catch (error) {
    if (!t.finished) await t.rollback();
    console.error('[-] Error al gestionar favoritos:', error);
    res.status(500).send('Error interno al procesar la acción.');
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// REPORT: Denuncia de publicación — un reporte por usuario, revisión auto ≥5
// ─────────────────────────────────────────────────────────────────────────────
export const reportPublication = async (req, res) => {
  try {
    const pubId                  = parsePositiveInt(req.params.id);
    const { reason, redirectTo } = req.body || {};

    if (!pubId) return res.status(400).send('ID de publicación inválido.');

    const validReasons = ['copyright', 'inappropiate_content', 'spam', 'other'];
    if (!reason || !validReasons.includes(reason)) {
      return res.status(400).send('Debés seleccionar un motivo válido para la denuncia.');
    }

    const userId = req.session?.user?.id;
    if (!userId) return res.status(401).send('Debés iniciar sesión para denunciar.');

    const publication = await Publication.findByPk(pubId);
    if (!publication) return res.status(404).send('Publicación no encontrada.');

    const existingReport = await PublicationReport.findOne({
      where: { publication_id: pubId, user_id: userId }
    });

    if (!existingReport) {
      const descriptionMap = {
        copyright:            'Violación de derechos de autor',
        inappropiate_content: 'Contenido inapropiado',
        spam:                 'Spam o publicidad',
        other:                'Otro motivo'
      };

      await PublicationReport.create({
        reason,
        description:    descriptionMap[reason],
        publication_id: pubId,
        user_id:        userId
      });

      const totalReports = await PublicationReport.count({ where: { publication_id: pubId, status: 'pending' } });
      if (totalReports >= 4) {
        await publication.update({ status: 'under_review' });
        console.log(`[!] Publicación ID ${pubId} -> under_review (${totalReports} reportes).`);
      }
    }

    const dest = redirectTo === 'detail' ? `/publication/${pubId}` : '/feed';
    res.redirect(dest);

  } catch (error) {
    console.error('[-] Error al guardar la denuncia:', error);
    res.status(500).send('Error interno al procesar la denuncia.');
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// COMMENT REPORT / MODERATION BY AUTHOR
// ─────────────────────────────────────────────────────────────────────────────
export const reportComment = async (req, res) => {
  try {
    const commentId = parsePositiveInt(req.params.commentId);
    if (!commentId) return res.status(400).send('ID de comentario inválido.');

    const { reason, description } = req.body || {};
    const userId = req.session?.user?.id;
    if (!userId) return res.status(401).send('Debés iniciar sesión.');

    const comment = await Comment.findByPk(commentId, { include: [{ model: Publication, as: 'publication' }] });
    if (!comment) return res.status(404).send('Comentario no encontrado.');
    if (comment.user_id === userId) return res.status(400).send('No podés denunciar tu propio comentario.');

    const validReasons = ['spam', 'inappropiate_language', 'other'];
    const finalReason = validReasons.includes(reason) ? reason : 'other';
    const cleanDesc = typeof description === 'string' ? description.trim() : '';

    const existing = await CommentReport.findOne({ where: { comment_id: commentId, user_id: userId } });
    if (!existing) {
      await CommentReport.create({
        comment_id: comment.id,
        user_id: userId,
        reason: finalReason,
        description: (cleanDesc || 'Denuncia de comentario').slice(0, 255),
      });
    }

    res.redirect(`/publication/${comment.publication_id}`);
  } catch (error) {
    console.error('[-] Error al denunciar comentario:', error);
    res.status(500).send('Error interno al denunciar comentario.');
  }
};

export const getCommentReports = async (req, res) => {
  try {
    const userId = req.session?.user?.id;
    const pubId = parsePositiveInt(req.params.id);
    if (!pubId) return res.status(404).render('404', { message: 'Publicación no encontrada.' });

    const publication = await Publication.findByPk(pubId);
    if (!publication) return res.status(404).render('404', { message: 'Publicación no encontrada.' });
    if (publication.user_id !== userId) return res.status(403).send('No autorizado.');

    const reports = await CommentReport.findAll({
      include: [
        { model: Comment, as: 'reported_comment', where: { publication_id: pubId }, include: [{ model: User, as: 'author', attributes: ['id', 'username'] }] },
        { model: User, as: 'reporter', attributes: ['id', 'username'] },
      ],
      order: [['createdAt', 'DESC']],
    });

    res.render('commentReports', { publication, reports, currentUser: req.session.user });
  } catch (error) {
    console.error('[-] Error al cargar denuncias de comentarios:', error);
    res.status(500).send('Error interno.');
  }
};

export const deleteCommentByAuthor = async (req, res) => {
  try {
    const userId = req.session?.user?.id;
    const commentId = parsePositiveInt(req.params.commentId);
    if (!commentId) return res.status(400).send('ID de comentario inválido.');

    const comment = await Comment.findByPk(commentId, { include: [{ model: Publication, as: 'publication' }] });
    if (!comment || !comment.publication) return res.status(404).send('Comentario no encontrado.');
    if (comment.publication.user_id !== userId) return res.status(403).send('No autorizado.');

    const pubId = comment.publication_id;
    await comment.destroy();
    res.redirect(`/publication/${pubId}/comment-reports`);
  } catch (error) {
    console.error('[-] Error al borrar comentario:', error);
    res.status(500).send('Error interno.');
  }
};

export const toggleComments = async (req, res) => {
  try {
    const userId = req.session?.user?.id;
    const pubId = parsePositiveInt(req.params.id);
    if (!pubId) return res.status(400).send('ID de publicación inválido.');

    const publication = await Publication.findByPk(pubId);
    if (!publication) return res.status(404).send('Publicación no encontrada.');
    if (publication.user_id !== userId) return res.status(403).send('No autorizado.');

    await publication.update({ active_comments: !publication.active_comments });
    res.redirect(`/publication/${pubId}`);
  } catch (error) {
    console.error('[-] Error al cambiar estado de comentarios:', error);
    res.status(500).send('Error interno.');
  }
};