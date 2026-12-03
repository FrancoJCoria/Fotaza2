import { Collection, Publication, Image } from '../models/index.js';
import { parsePositiveInt } from '../helpers/validations.js';

export const getCollections = async (req, res) => {
  try {
    const userId = req.session.user.id;
    const collections = await Collection.findAll({
      where: { user_id: userId },
      include: [{ model: Publication, as: 'publications', attributes: ['id', 'title'], through: { attributes: [] } }],
      order: [['createdAt', 'DESC']],
    });

    // Asegurar colección de favoritos
    let favorites = collections.find(c => c.type === 'favorites');
    if (!favorites) {
      favorites = await Collection.create({ title: 'Mis Favoritos', user_id: userId, type: 'favorites', status: 'private' });
      collections.unshift(favorites);
    }

    res.render('collections', { collections, currentUser: req.session.user });
  } catch (error) {
    console.error('[-] Error al cargar colecciones:', error);
    res.status(500).send('Error interno al cargar colecciones.');
  }
};

export const createCollection = async (req, res) => {
  try {
    const userId = req.session.user.id;
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    if (!title) return res.redirect('/collections');
    if (title.length > 100) return res.status(400).send('El título de la colección no puede superar los 100 caracteres.');
    await Collection.create({ title, user_id: userId, type: 'custom', status: 'private' });
    res.redirect('/collections');
  } catch (error) {
    console.error('[-] Error al crear colección:', error);
    res.status(500).send('Error interno al crear colección.');
  }
};

export const getCollectionDetail = async (req, res) => {
  try {
    const userId = req.session.user.id;
    const collectionId = parsePositiveInt(req.params.id);
    if (!collectionId) return res.status(404).render('404', { message: 'Colección no encontrada.' });
    const collection = await Collection.findOne({
      where: { id: collectionId, user_id: userId },
      include: [{
        model: Publication,
        as: 'publications',
        include: [{ model: Image, as: 'images' }],
      }],
    });
    if (!collection) return res.status(404).render('404', { message: 'Colección no encontrada.' });
    res.render('collectionDetail', { collection, currentUser: req.session.user });
  } catch (error) {
    console.error('[-] Error al cargar colección:', error);
    res.status(500).send('Error interno al cargar la colección.');
  }
};

export const addToCollection = async (req, res) => {
  try {
    const userId = req.session.user.id;
    const collectionId = parsePositiveInt(req.params.id);
    const publicationId = parsePositiveInt(req.body?.publicationId);
    if (!collectionId) return res.status(404).send('Colección no encontrada.');
    if (!publicationId) return res.status(400).send('ID de publicación inválido.');

    const collection = await Collection.findOne({ where: { id: collectionId, user_id: userId } });
    if (!collection) return res.status(404).send('Colección no encontrada.');
    const publication = await Publication.findByPk(publicationId);
    if (!publication) return res.status(404).send('Publicación no encontrada.');

    const exists = await collection.hasPublication(publication);
    if (!exists) await collection.addPublication(publication);
    res.redirect(`/collections/${collectionId}`);
  } catch (error) {
    console.error('[-] Error al agregar a colección:', error);
    res.status(500).send('Error interno.');
  }
};

export const removeFromCollection = async (req, res) => {
  try {
    const userId = req.session.user.id;
    const collectionId = parsePositiveInt(req.params.id);
    const publicationId = parsePositiveInt(req.params.publicationId);
    if (!collectionId || !publicationId) return res.status(400).send('Parámetros inválidos.');

    const collection = await Collection.findOne({ where: { id: collectionId, user_id: userId } });
    if (!collection) return res.status(404).send('Colección no encontrada.');
    const publication = await Publication.findByPk(publicationId);
    if (publication) await collection.removePublication(publication);
    res.redirect(`/collections/${collectionId}`);
  } catch (error) {
    console.error('[-] Error al quitar de colección:', error);
    res.status(500).send('Error interno.');
  }
};
