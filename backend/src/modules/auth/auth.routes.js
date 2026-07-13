import { Router } from 'express';
import { authLimiter } from '../../middleware/rateLimit.js';
import { authenticate } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { authController } from './auth.controller.js';
import { registerSchema, loginSchema, refreshSchema } from './auth.validation.js';

const router = Router();

// Rate-limit the credential/token endpoints.
router.post('/register', authLimiter, validate(registerSchema), authController.register);
router.post('/login', authLimiter, validate(loginSchema), authController.login);
router.post('/refresh', authLimiter, validate(refreshSchema), authController.refresh);
router.post('/logout', validate(refreshSchema), authController.logout);
router.get('/me', authenticate, authController.me);

export default router;
