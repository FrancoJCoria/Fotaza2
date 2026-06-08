import { Router } from 'express';

const publications = Router();

publications.get('/create', (req, res) => res.send('Formulario de subida'));

publications.post('/create', (req, res) => res.send('Procesando subida...'));

publications.post('/:id/comments', (req, res) => res.send('Procesando subida...'));

publications.post('/:id/rate', (req, res) => res.send('Procesando subida...') );

publications.post('/:id/interest', (req, res) => res.send('Me interesa jeje'));

export default publications;
