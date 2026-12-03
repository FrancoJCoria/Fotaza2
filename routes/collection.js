import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { getCollections, createCollection, getCollectionDetail, addToCollection, removeFromCollection } from '../controllers/collection.js';

const collection = Router();
collection.get('/', authMiddleware, getCollections);
collection.post('/create', authMiddleware, createCollection);
collection.get('/:id', authMiddleware, getCollectionDetail);
collection.post('/:id/add', authMiddleware, addToCollection);
collection.post('/:id/remove/:publicationId', authMiddleware, removeFromCollection);

export default collection;
