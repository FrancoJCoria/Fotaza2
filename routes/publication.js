import { Router } from 'express';
import { uploadMiddleware } from '../helpers/cloudinary.js';
import {
  renderCreateForm,
  createPublication,
  getPublicationDetail,
  addComment,
  rateImage,
  toggleInterest,
  reportPublication
} from '../controllers/publication.js';
import { authMiddleware } from '../middleware/auth.js';

const publication = Router();

// ─── Formulario de creación (requiere sesión activa) ─────────────────────────
publication.get('/create', authMiddleware, renderCreateForm);

// ─── Procesar nueva publicación: múltiples imágenes via multer.array() ────────
// El campo del <input type="file" multiple name="images"> debe llamarse "images"
// Limite: máximo 5 imágenes por publicación
publication.post(
  '/create',
  authMiddleware,
  uploadMiddleware.array('images', 5),
  createPublication
);

// ─── Detalle público de una publicación ──────────────────────────────────────
publication.get('/:id', getPublicationDetail);

// ─── Agregar comentario in-place (desde el feed o desde el detalle) ───────────
publication.post('/:id/comment', authMiddleware, addComment);

// ─── Valorar con estrellas 1-5 (upsert, evita votos duplicados) ──────────────
publication.post('/:id/rate', authMiddleware, rateImage);

// ─── Guardar / quitar de la colección "Favoritos" ────────────────────────────
publication.post('/:id/interest', authMiddleware, toggleInterest);

// ─── Denunciar una publicación ────────────────────────────────────────────────
publication.post('/:id/report', authMiddleware, reportPublication);

export default publication;
