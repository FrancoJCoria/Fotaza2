import { Publication, Image, User, Tag, Comment, Rating, PublicationReport } from '../models/index.js';
import { Op } from 'sequelize';
import { uploadToCloudinary } from '../helpers/cloudinary.js';

export const renderCreateForm = (req, res) => {
  res.render('createPublication');
};

export const createPublication = async (req, res) => {
  try {
    const { title, description, hasCopyright, watermarkText } = req.body;
    const file = req.file;

    if (!file) {
      return res.status(400).send('Debes seleccionar una imagen para publicar.');
    }

    // Convertimos el string del switch de HTML a un booleano puro de JavaScript
    const isProtected = hasCopyright === 'true';

    console.log('⏳ Iniciando el circuito de subida...');
    // Llamamos al helper enviando el archivo y los parámetros de Sharp
    const cloudinaryResult = await uploadToCloudinary(file.buffer, isProtected, watermarkText);
    console.log('✅ Subida concretada con éxito.');

    // Captura el ID del usuario en sesión (o por defecto el 1)
    const userId = req.session?.user?.id || 1;

    // Guardamos la publicación en PostgreSQL
    const newPub = await Publication.create({
      title,
      description,
      user_id: userId
    });

    // Guardamos el registro de la imagen con la URL directa y limpia de Cloudinary
    await Image.create({
      url: cloudinaryResult.secure_url,       // Ya viene con los píxeles de la marca de agua grabados
      public_id: cloudinaryResult.public_id,
      licence: isProtected,                   // Guarda true o false de forma limpia en tu columna booleana
      publication_id: newPub.id
    });

    res.redirect('/feed');

  } catch (error) {
    console.error('Error en el controlador de publicaciones con Sharp:', error);
    res.status(500).send('Error interno del servidor al procesar la publicación.');
  }
};


export const getFeed = async (req, res) => {
  try {
    // 1. Capturamos el parámetro único de búsqueda (ej: /feed?search=marcos)
    const { search } = req.query;

    // 2. Armamos la súper condición de búsqueda flexible
    let whereCondition = {};
    let tagIncludeCondition = { model: Tag, as: 'tags' };
    let authorIncludeCondition = { model: User, as: 'author', attributes: ['username'] };

    if (search) {
      // Buscamos que coincida en el Título de la publicación,
      // O en el username del Autor (Persona), 
      // O en el nombre de la Etiqueta (Tag).
      whereCondition = {
        [Op.or]: [
          { title: { [Op.iLike]: `%${search}%` } },
          // Filtro por Persona (buscando en el modelo User asociado)
          { '$author.username$': { [Op.iLike]: `%${search}%` } },
          // Filtro por Etiqueta (buscando en el modelo Tag asociado)
          { '$tags.name$': { [Op.iLike]: `%${search}%` } }
        ]
      };
    }

    // 3. Consultamos la base de datos usando tus alias reales del index.js
    const publications = await Publication.findAll({
      where: whereCondition,
      include: [
        { model: Image, as: 'images' },
        authorIncludeCondition,
        tagIncludeCondition
      ],
      order: [['id', 'DESC']] // Cronológico básico
    });

    // 4. Procesamos los promedios de valoración para la vista
    const processedPubs = publications.map(pub => {
      let totalVotos = 0;
      let promedioGlobal = 0;

      if (pub.images && pub.images.length > 0) {
        let sumaPuntos = 0;
        pub.images.forEach(img => {
          const ratingData = img.Rating || img.rating;
          if (ratingData) {
            totalVotos++;
            sumaPuntos += ratingData.points || 0;
          }
        });
        if (totalVotos > 0) {
          promedioGlobal = sumaPuntos / totalVotos;
        }
      }

      return {
        ...pub.toJSON(),
        totalVotos,
        promedio: promedioGlobal.toFixed(1),
        esDestacada: promedioGlobal >= 4.0 && totalVotos >= 2
      };
    });

    // Criterio de balance preferencial exigido por el TPI
    const destacadas = processedPubs.filter(p => p.esDestacada);
    const regulares = processedPubs.filter(p => !p.esDestacada);
    const finalFeed = [...destacadas, ...regulares];

    // 5. Renderizamos la vista pasando los resultados y lo que buscó el usuario
    res.render('feed', { 
      publications: finalFeed,
      searchQuery: search || ''
    });

  } catch (error) {
    console.error('Error en el súper buscador del feed:', error);
    res.status(500).send('Error interno del servidor en el buscador.');
  }
};


export const getPublicationDetail = async (req, res) => {
  try {
    const { id } = req.params;

    const publication = await Publication.findByPk(id, {
      include: [
        { model: Image, as: 'images' },
        { model: User, as: 'author', attributes: ['id', 'username'] },
        { model: Tag, as: 'tags' },
        {
          model: Comment,
          as: 'comments',
          include: [{ model: User, as: 'author', attributes: ['username'] }]
        }
      ],

      order: [[{ model: Comment, as: 'comments' }, 'id', 'ASC']]
    });

    if (!publication) {
      return res.status(404).send('La publicación no existe.');
    }

    let totalVotos = 0;
    let promedioGlobal = 0;

    if (publication.images && publication.images.length > 0) {
      let sumaPuntos = 0;
      publication.images.forEach(img => {
        const ratingData = img.Rating || img.rating;
        if (ratingData) {
          totalVotos++;
          sumaPuntos += ratingData.points || 0;
        }
      });
      if (totalVotos > 0) {
        promedioGlobal = sumaPuntos / totalVotos;
      }
    }


    res.render('publicationDetail', {
      pub: {
        ...publication.toJSON(),
        totalVotos,
        promedio: promedioGlobal.toFixed(1)
      },
      currentUser: req.session?.user || null
    });

  } catch (error) {
    console.error('Error al cargar el detalle de la publicación:', error);
    res.status(500).send('Error interno del servidor');
  }
};

// Controlador para crear un comentario en la base de datos
export const addComment = async (req, res) => {
  try {
    const { id } = req.params; // ID de la publicación que viene en la URL
    const { content } = req.body; // Texto del comentario enviado desde el formulario

    // 1. Validar que el comentario no venga vacío
    if (!content || content.trim() === '') {
      return res.status(400).send('El contenido del comentario no puede estar vacío.');
    }

    // 2. Obtener el ID del usuario en sesión
    // Nota: Como estamos simulando de momento, usamos un ID fijo (ej: 1) o capturamos req.session.user.id
    const userId = req.session?.user?.id; 

    // 3. Crear el registro usando los nombres de columna de tu index.js (user_id y publication_id)
    await Comment.create({
      content: content.trim(),
      user_id: userId,          // Mapea con foreignKey: 'user_id' de tu User
      publication_id: id        // Mapea con foreignKey: 'publication_id' de tu Publication
    });

    // 4. Una vez creado, redirigimos de vuelta a la misma pantalla del detalle para que se refresque
    res.redirect(`/publication/${id}`);

  } catch (error) {
    console.error('Error al guardar el comentario:', error);
    res.status(500).send('Error interno del servidor al procesar el comentario');
  }
};

export const rateImage = async (req, res) => {
  try {
    const { id } = req.params; // Este id va a ser el ID de la PUBLICACIÓN que viene en la URL
    const { points } = req.body; // Los puntos (estrellas) elegidos por el usuario (ej: 1, 2, 3, 4, 5)

    // 1. Validar que los puntos sean un número válido entre 1 y 5
    const ratingPoints = parseInt(points);
    if (isNaN(ratingPoints) || ratingPoints < 1 || ratingPoints > 5) {
      return res.status(400).send('La valoración debe ser un número entre 1 y 5.');
    }

    // 2. Obtener el usuario autenticado en sesión
    // Nota: Como estamos en etapa de desarrollo, capturamos req.session?.user?.id o dejamos un ID temporal
    const userId = req.session?.user?.id || 1; 

    // 3. Buscar la publicación y su imagen asociada para validar el autor
    const publication = await Publication.findByPk(id, {
      include: [{ model: Image, as: 'images' }]
    });

    if (!publication) {
      return res.status(404).send('La publicación no existe.');
    }

    // REGLA DEL TPI: No puede valorizarla el propio autor de la publicación
    if (publication.user_id === userId) {
      return res.status(403).send('No podés votar tu propia publicación.');
    }

    // Verificamos que la publicación tenga al menos una imagen para calificar
    if (!publication.images || publication.images.length === 0) {
      return res.status(400).send('Esta publicación no contiene imágenes para valorar.');
    }

    const imageId = publication.images[0].id; // Tomamos el ID de la primera imagen

    // 4. REGLA DEL TPI: Se puede valorar una sola vez por usuario
    // Usamos findOrCreate para buscar si ya votó. Si no votó, lo crea; si ya existe, actualizamos los puntos (upsert)
    const [rating, created] = await Rating.findOrCreate({
      where: {
        user_id: userId,
        image_id: imageId
      },
      defaults: {
        points: ratingPoints
      }
    });

    // Si el registro ya existía (created === false), le cambiamos los puntos por la nueva calificación
    if (!created) {
      rating.points = ratingPoints;
      await rating.save();
    }

    // 5. Redirigimos al detalle de la publicación para ver el promedio actualizado
    res.redirect(`/publication/${id}`);

  } catch (error) {
    console.error('Error al guardar la valoración:', error);
    res.status(500).send('Error interno del servidor al procesar el voto.');
  }
};

export const reportPublication = async (req, res) => {
  try {
    const { id } = req.params; // ID de la publicación denunciada
    const { reason } = req.body; // El motivo elegido desde el selector de Pug

    if (!reason) {
      return res.status(400).send('Debes seleccionar un motivo válido para efectuar la denuncia.');
    }

    // Obtenemos el ID del usuario en sesión (puedes dejar 1 temporal para pruebas locales)
    const userId = req.session?.user?.id || 1;

    // 1. Crear el reporte en la tabla 'PublicationReport' usando tus llaves foráneas exactas
    await PublicationReport.create({
      reason: reason,
      publication_id: id, // foreignKey configurada en tu index.js para Publication
      user_id: userId,    // foreignKey configurada en tu index.js para User (denunciante)
    });

    // 2. Contar cuántas denuncias acumuladas tiene esta publicación en total
    const countReports = await PublicationReport.count({
      where: { publication_id: id }
    });

    console.log(`[+] Publicación ID ${id} acumuló un total de ${countReports} reportes.`);

    // NOTA PARA EL FUTURO: Si deseas ocultarla del feed común de inmediato al llegar a 3, 
    // podrías hacer un update de un campo 'active: false' en el modelo Publication aquí.

    // Redirigimos de vuelta al feed principal para confirmar la acción de forma limpia
    res.redirect('/feed');

  } catch (error) {
    console.error('[-] Error al guardar la denuncia de la publicación:', error);
    res.status(500).send('Error interno del servidor al procesar la denuncia.');
  }
};