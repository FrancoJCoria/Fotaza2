import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { getModerationDashboard, dismissReports, banPublication } from '../controllers/moderation.js';

const moderation = Router();
moderation.get('/', authMiddleware, getModerationDashboard);
moderation.post('/:publicationId/dismiss', authMiddleware, dismissReports);
moderation.post('/:publicationId/ban', authMiddleware, banPublication);

export default moderation;
