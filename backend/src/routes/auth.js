import { Router } from 'express';
import { signup, login, logout, me } from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';
import { signupValidation, loginValidation } from '../middleware/validation.js';

const router = Router();

router.post('/signup', signupValidation, signup);
router.post('/login', loginValidation, login);
router.post('/logout', logout);
router.get('/me', authenticate, me);

export default router;
