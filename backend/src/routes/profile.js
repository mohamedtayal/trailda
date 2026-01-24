import { Router } from 'express';
import { createProfile, updateProfile, getProfile, getMyProfile } from '../controllers/profileController.js';
import { authenticate } from '../middleware/auth.js';
import { profileValidation, idParam } from '../middleware/validation.js';
import { checkNotBlocked } from '../middleware/security.js';

const router = Router();

router.post('/', authenticate, profileValidation, createProfile);
router.put('/', authenticate, updateProfile);
router.get('/me', authenticate, getMyProfile);
router.get('/:id', authenticate, idParam, checkNotBlocked, getProfile);

export default router;
