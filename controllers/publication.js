import { Publication, Image, User, Tag, Comment, Rating, PublicationReport, Collection } from '../models/index.js';
import { Op } from 'sequelize';
import sequelize from '../models/config.js';
import { uploadManyToCloudinary } from '../helpers/cloudinary.js';

// ─────────────────────────────────────────────────────────────────────────────
// RENDER FORM: Formulario de creación
// ─────────────────────────────────────────────────────────────────────────────
export const renderCreateForm = (_req, res) => {
  res.render('createPublication');
};

// ─────────────────────────────────────────────────────────────────────────────
// CREATE: Publicación con múltiples imágenes, Sharp por cada una y Promise.all
// ─────────────────────────────────────────────────────────────────────────────
export const createPublication = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { title, description, hasCopyright, watermarkText } = req.body;
    const files = req.files;

    if (!files || files.length === 0) {
      await t.rollback();
      return res.status(400).send('Debés seleccionar al menos una imagen para publicar.');
    }

    const userId = req.session?.user?.id;
    if (!userId) {
      await t.rollback();
      return res.status(401).send('Debés iniciar sesión para publicar.');
    }

    const isProtected = hasCopyright === 'true';

    const cloudinaryResults = await uploadManyToCloudinary(files, isProtected, watermarkText);

    const newPub = await Publication.create(
      { title, description, user_id: userId },
      { transaction: t }
    );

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
    await t.rollback();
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
    const { search }    = req.query;
    const currentUser   = req.session?.user || null;
    const currentUserId = currentUser?.id   || null;
    const searchTrimmed = search ? search.trim() : '';

    const whereCondition = searchTrimmed !== ''
      ? { status: 'active', title: { [Op.iLike]: `%${searchTrimmed}%` } }
      : { status: 'active' };

    // Consulta principal — ratings embebidos en cada imagen para calcularlos en JS
    const publications = await Publication.findAll({
      where: whereCondition,
      include: [
        {
          model: Image,
          as:    'images',
          include: [{ model: Rating, as: 'ratings', required: false }]
        },
        {
          model:      User,
          as:         'author',
          attributes: ['id', 'username', 'name']
        },
        {
          model:    Tag,
          as:       'tags',
          required: false
        },
        {
          model:    Comment,
          as:       'comments',
          required: false,
          include:  [{ model: User, as: 'author', attributes: ['id', 'username'] }]
        }
      ],
      order:    [['id', 'DESC']],
      subQuery: false
    });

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

    // Destacadas primero, luego el resto cronológico
    const finalFeed = [
      ...processedPubs.filter(p => p.esDestacada),
      ...processedPubs.filter(p => !p.esDestacada)
    ];

    res.render('feed', {
      publications: finalFeed,
      searchQuery:  searchTrimmed,
      currentUser
    });

  } catch (error) {
    console.error('[-] Error en el feed:', error);
    res.status(500).send('Error interno del servidor en el feed.');
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// DETAIL: Detalle completo de una publicación con imágenes enriquecidas
// ─────────────────────────────────────────────────────────────────────────────
export const getPublicationDetail = async (req, res) => {
  try {
    const { id }      = req.params;
    const currentUser = req.session?.user || null;

    const publication = await Publication.findByPk(id, {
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
    const { id }                  = req.params;
    const { content, redirectTo } = req.body;
    const isAjax = req.headers['x-requested-with'] === 'XMLHttpRequest';

    if (!content || content.trim() === '') {
      if (isAjax) return res.status(400).json({ error: 'El comentario no puede estar vacío.' });
      return res.status(400).send('El comentario no puede estar vacío.');
    }

    const userId = req.session?.user?.id;
    if (!userId) {
      if (isAjax) return res.status(401).json({ error: 'Debés iniciar sesión para comentar.' });
      return res.status(401).send('Debés iniciar sesión para comentar.');
    }

    const pub = await Publication.findByPk(id, { attributes: ['id', 'active_comments'] });
    if (!pub) {
      if (isAjax) return res.status(404).json({ error: 'Publicación no encontrada.' });
      return res.status(404).send('Publicación no encontrada.');
    }

    if (!pub.active_comments) {
      if (isAjax) return res.status(403).json({ error: 'Los comentarios están deshabilitados en esta publicación.' });
      return res.status(403).send('Los comentarios están deshabilitados en esta publicación.');
    }

    const newComment = await Comment.create({
      content:        content.trim(),
      user_id:        userId,
      publication_id: parseInt(id, 10)
    });

    if (isAjax) {
      const full = await Comment.findByPk(newComment.id, {
        include: [{ model: User, as: 'author', attributes: ['id', 'username'] }]
      });
      return res.json({
        comment: {
          id:        full.id,
          content:   full.content,
          author:    { username: full.author?.username || 'anónimo' },
          createdAt: full.createdAt
        }
      });
    }

    const dest = redirectTo === 'detail' ? `/publication/${id}` : '/feed';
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
    const { imageId }           = req.params;                 // viene de la URL
    const { score, redirectTo } = req.body;
    const ratingScore           = parseInt(score,   10);
    const imageIdInt            = parseInt(imageId, 10);
    const isAjax                = req.headers['x-requested-with'] === 'XMLHttpRequest';

    if (isNaN(ratingScore) || ratingScore < 1 || ratingScore > 5) {
      await t.rollback();
      if (isAjax) return res.status(400).json({ error: 'La valoración debe ser un número entero entre 1 y 5.' });
      return res.status(400).send('La valoración debe ser un número entero entre 1 y 5.');
    }

    if (isNaN(imageIdInt)) {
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

    if (!image) {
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
    const pubId = image.publication.id;
    const dest  = redirectTo === 'detail' ? `/publication/${pubId}` : '/feed';
    res.redirect(dest);

  } catch (error) {
    await t.rollback();
    console.error('[-] Error al guardar la valoración:', error);
    const isAjax = req.headers['x-requested-with'] === 'XMLHttpRequest';
    if (isAjax) return res.status(500).json({ error: 'Error interno al procesar el voto.' });
    res.status(500).send('Error interno al procesar el voto.');
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// INTEREST: Toggle guardar/quitar publicación en colección "Favoritos"
// ─────────────────────────────────────────────────────────────────────────────
export const toggleInterest = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { id }         = req.params;
    const { redirectTo } = req.body;

    const userId = req.session?.user?.id;
    if (!userId) {
      await t.rollback();
      return res.status(401).send('Debés iniciar sesión para guardar publicaciones.');
    }

    const publication = await Publication.findByPk(id);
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

    const dest = redirectTo === 'detail' ? `/publication/${id}` : '/feed';
    res.redirect(dest);

  } catch (error) {
    await t.rollback();
    console.error('[-] Error al gestionar el interés:', error);
    res.status(500).send('Error interno al procesar la acción.');
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// REPORT: Denuncia de publicación — un reporte por usuario, revisión auto ≥5
// ─────────────────────────────────────────────────────────────────────────────
export const reportPublication = async (req, res) => {
  try {
    const { id }             = req.params;
    const { reason, redirectTo } = req.body;

    const validReasons = ['copyright', 'inappropiate_content', 'spam', 'other'];
    if (!reason || !validReasons.includes(reason)) {
      return res.status(400).send('Debés seleccionar un motivo válido para la denuncia.');
    }

    const userId = req.session?.user?.id;
    if (!userId) return res.status(401).send('Debés iniciar sesión para denunciar.');

    const publication = await Publication.findByPk(id);
    if (!publication) return res.status(404).send('Publicación no encontrada.');

    const existingReport = await PublicationReport.findOne({
      where: { publication_id: id, user_id: userId }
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
        publication_id: parseInt(id, 10),
        user_id:        userId
      });

      const totalReports = await PublicationReport.count({ where: { publication_id: id } });
      if (totalReports >= 5) {
        await publication.update({ status: 'under_review' });
        console.log(`[!] Publicación ID ${id} → under_review (${totalReports} reportes).`);
      }
    }

    const dest = redirectTo === 'detail' ? `/publication/${id}` : '/feed';
    res.redirect(dest);

  } catch (error) {
    console.error('[-] Error al guardar la denuncia:', error);
    res.status(500).send('Error interno al procesar la denuncia.');
  }
};