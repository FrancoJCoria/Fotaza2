import { Router } from 'express'; 
import { uploadMiddleware } from '../helpers/cloudinary.js';
import { getFeed } from '../controllers/publication.js';
import { toggleFollow } from '../controllers/user.js';
import publication from './publication.js'; 

const web = Router();

web.get('/feed', getFeed);

web.post('/follow/:userId', toggleFollow);

web.use('/publication',publication)

export default web;