import { Router } from 'express';
import { authMiddleware, validatorMiddleware } from '../middleware/auth.js';
import { getModerationDashboard, dismissReports, banPublication } from '../controllers/moderation.js';

const moderation = Router();
moderation.use(authMiddleware, validatorMiddleware);
moderation.get('/', getModerationDashboard);
moderation.post('/:publicationId/dismiss', dismissReports);
moderation.post('/:publicationId/ban', banPublication);

export default moderation;
