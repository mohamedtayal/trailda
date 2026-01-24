import { Router } from 'express';
import { getDiscoveryFeed, getProfileDetail } from '../controllers/discoveryController.js';
import { authenticate } from '../middleware/auth.js';
import { idParam } from '../middleware/validation.js';

const router = Router();

router.get('/', authenticate, getDiscoveryFeed);
router.get('/:id', authenticate, idParam, getProfileDetail);

export default router;
