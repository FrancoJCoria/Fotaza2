import { Router } from 'express';
import { uploadMiddleware } from '../helpers/cloudinary.js';
import {
  renderCreateForm,
  createPublication,
  getPublicationDetail,
  addComment,
  rateImage,
  toggleInterest,
  toggleFavorite,
  reportPublication,
  reportComment,
  getCommentReports,
  deleteCommentByAuthor,
  toggleComments
} from '../controllers/publication.js';
import { authMiddleware } from '../middleware/auth.js';

const publication = Router();

// ─── Formulario de creación (requiere sesión activa) ─────────────────────────
publication.get('/create', authMiddleware, renderCreateForm);

// ─── Procesar nueva publicación: múltiples imágenes via multer.array() ────────
// El campo del <input type="file" multiple name="images"> debe llamarse "images"
// Límite: máximo 5 imágenes por publicación
publication.post(
  '/create',
  authMiddleware,
  uploadMiddleware.array('images', 5),
  createPublication
);

// ─── Valorar una imagen específica por su ID (entidad independiente) ──────────
// Ruta: POST /publication/image/:imageId/rate
// El imageId viene en req.params — la publicación se infiere desde la imagen
publication.post('/image/:imageId/rate', authMiddleware, rateImage);

// ─── Moderación de comentarios por autor ─────────────────────────────────────
publication.post('/comment/:commentId/report', authMiddleware, reportComment);
publication.post('/comment/:commentId/delete', authMiddleware, deleteCommentByAuthor);
publication.get('/:id/comment-reports', authMiddleware, getCommentReports);
publication.post('/:id/comments/toggle', authMiddleware, toggleComments);

// ─── Detalle público de una publicación ──────────────────────────────────────
publication.get('/:id', getPublicationDetail);

// ─── Agregar comentario in-place (desde el feed o desde el detalle) ───────────
publication.post('/:id/comment', authMiddleware, addComment);

// ─── "Me interesa" (compra/contacto) ─────────────────────────────────────────
publication.post('/:id/interest', authMiddleware, toggleInterest);

// ─── Guardar / quitar de favoritos ───────────────────────────────────────────
publication.post('/:id/favorite', authMiddleware, toggleFavorite);

// ─── Denunciar una publicación ────────────────────────────────────────────────
publication.post('/:id/report', authMiddleware, reportPublication);

export default publication;
