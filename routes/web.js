import { Router } from 'express';
import { getFeed, getFollowingFeed } from '../controllers/publication.js';
import { toggleFollow, getProfile } from '../controllers/user.js';
import { authMiddleware } from '../middleware/auth.js';

const web = Router();

// ─── Feed principal con buscador unificado (público) ─────────────────────────
web.get('/feed', getFeed);
web.get('/following', authMiddleware, getFollowingFeed);

// ─── Follow / Unfollow (M:N) — requiere sesión ───────────────────────────────
web.post('/follow/:userId', authMiddleware, toggleFollow);

// ─── Perfil público de un fotógrafo (accesible sin sesión) ───────────────────
web.get('/profile/:username', getProfile);

export default web;