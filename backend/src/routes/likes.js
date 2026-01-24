import { Router } from 'express';
import { likeUser, passUser, getLikedMe } from '../controllers/likeController.js';
import { authenticate } from '../middleware/auth.js';
import { idParam } from '../middleware/validation.js';
import { checkNotBlocked } from '../middleware/security.js';

const router = Router();

router.post('/:id/like', authenticate, idParam, checkNotBlocked, likeUser);
router.post('/:id/pass', authenticate, idParam, checkNotBlocked, passUser);
router.get('/liked-me', authenticate, getLikedMe);

export default router;
