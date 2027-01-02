// Auth routes
import { Router } from 'express';
import { authController } from '../controllers/authController.js';
import { validate, schemas } from '../middleware/validate.js';
import { requireAuth } from '../middleware/requireAuth.js';

const router = Router();

router.post('/register', validate(schemas.register), authController.register);
router.post('/login', validate(schemas.login), authController.login);
router.post('/forgot-password', validate(schemas.forgotPassword), authController.forgotPassword);
router.post('/reset-password', validate(schemas.resetPassword), authController.resetPassword);
router.get('/me', requireAuth, authController.me);

export default router;