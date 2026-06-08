import { Router } from 'express'; 
 
const web = Router();

web.get('/feed', (req, res) => res.render('feed', { publications: []}));

web.get('/profile/:username', (req, res) => res.render('Procesando Usuario...'));

web.post('/follow/:userId', (req, res) => res.send('Procesando subida...'));

export default web;