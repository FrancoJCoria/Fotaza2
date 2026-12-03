import { Collection, Publication, Image } from '../models/index.js';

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
    const title = (req.body.title || '').trim();
    if (!title) return res.redirect('/collections');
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
    const { id } = req.params;
    const collection = await Collection.findOne({
      where: { id, user_id: userId },
      include: [{
        model: Publication,
        as: 'publications',
        include: [{ model: Image, as: 'images' }],
      }],
    });
    if (!collection) return res.status(404).send('Colección no encontrada.');
    res.render('collectionDetail', { collection, currentUser: req.session.user });
  } catch (error) {
    console.error('[-] Error al cargar colección:', error);
    res.status(500).send('Error interno al cargar la colección.');
  }
};

export const addToCollection = async (req, res) => {
  try {
    const userId = req.session.user.id;
    const { id } = req.params; // collection id
    const publicationId = parseInt(req.body.publicationId, 10);
    const collection = await Collection.findOne({ where: { id, user_id: userId } });
    if (!collection) return res.status(404).send('Colección no encontrada.');
    const publication = await Publication.findByPk(publicationId);
    if (!publication) return res.status(404).send('Publicación no encontrada.');

    const exists = await collection.hasPublication(publication);
    if (!exists) await collection.addPublication(publication);
    res.redirect(`/collections/${id}`);
  } catch (error) {
    console.error('[-] Error al agregar a colección:', error);
    res.status(500).send('Error interno.');
  }
};

export const removeFromCollection = async (req, res) => {
  try {
    const userId = req.session.user.id;
    const { id, publicationId } = req.params;
    const collection = await Collection.findOne({ where: { id, user_id: userId } });
    if (!collection) return res.status(404).send('Colección no encontrada.');
    const publication = await Publication.findByPk(publicationId);
    if (publication) await collection.removePublication(publication);
    res.redirect(`/collections/${id}`);
  } catch (error) {
    console.error('[-] Error al quitar de colección:', error);
    res.status(500).send('Error interno.');
  }
};
