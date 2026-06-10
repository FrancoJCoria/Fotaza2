import { Router } from 'express';
import { uploadMiddleware } from '../helpers/cloudinary.js';
import {getPublicationDetail, addComment, rateImage, createPublication, reportPublication, renderCreateForm } from '../controllers/publication.js';

const publication = Router();

publication.get('/create', renderCreateForm);
publication.post('/create', uploadMiddleware.single('image'), createPublication);
publication.get('/:id', getPublicationDetail);
publication.post('/:id/comment', addComment);
publication.post('/:id/rate', rateImage);
publication.post('/:id/report', reportPublication);

publication.post('/:id/interest', (req, res) => res.send('Me interesa jeje'));

export default publication;
