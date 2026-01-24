import { Router } from 'express';
import { getMatches, unmatch, getMatchById } from '../controllers/matchController.js';
import { getMessages, sendMessage, markAsRead } from '../controllers/messageController.js';
import { authenticate } from '../middleware/auth.js';
import { idParam, messageValidation } from '../middleware/validation.js';
import { checkMatchAccess, messageRateLimit } from '../middleware/security.js';

const router = Router();

// Matches
router.get('/', authenticate, getMatches);
router.get('/:id', authenticate, idParam, getMatchById);
router.delete('/:id', authenticate, idParam, unmatch);

// Messages within a match
router.get('/:id/messages', authenticate, idParam, checkMatchAccess, getMessages);
router.post('/:id/messages', authenticate, idParam, checkMatchAccess, messageRateLimit, messageValidation, sendMessage);
router.put('/:id/messages/read', authenticate, idParam, checkMatchAccess, markAsRead);

export default router;
