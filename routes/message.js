import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { getConversations, getConversation, sendMessage } from '../controllers/message.js';

const message = Router();
message.get('/', authMiddleware, getConversations);
message.get('/:userId', authMiddleware, getConversation);
message.post('/:userId', authMiddleware, sendMessage);

export default message;
