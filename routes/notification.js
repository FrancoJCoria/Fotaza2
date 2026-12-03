import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { getNotifications, markNotificationRead, markAllNotificationsRead } from '../controllers/notification.js';

const notification = Router();
notification.get('/', authMiddleware, getNotifications);
notification.post('/:id/read', authMiddleware, markNotificationRead);
notification.post('/read-all', authMiddleware, markAllNotificationsRead);

export default notification;
