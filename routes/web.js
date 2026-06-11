import { Router } from 'express';
import { getFeed }       from '../controllers/publication.js';
import { toggleFollow, getProfile } from '../controllers/user.js';
import { authMiddleware } from '../middleware/auth.js';

const web = Router();

// ─── Feed principal con buscador unificado (requiere sesión) ─────────────────
web.get('/feed', authMiddleware, getFeed);

// ─── Follow / Unfollow (M:N) — requiere sesión ───────────────────────────────
web.post('/follow/:userId', authMiddleware, toggleFollow);

// ─── Perfil público de un fotógrafo (accesible sin sesión) ───────────────────
web.get('/profile/:username', getProfile);

export default web;