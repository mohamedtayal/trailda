import { Router } from 'express';
import { blockUser, unblockUser, getBlockedUsers, reportUser } from '../controllers/safetyController.js';
import { authenticate } from '../middleware/auth.js';
import { idParam, reportValidation } from '../middleware/validation.js';

const router = Router();

router.get('/blocked', authenticate, getBlockedUsers);
router.post('/block/:id', authenticate, idParam, blockUser);
router.delete('/block/:id', authenticate, idParam, unblockUser);
router.post('/report/:id', authenticate, idParam, reportValidation, reportUser);

export default router;
