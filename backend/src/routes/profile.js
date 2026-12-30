// Profile routes
import { Router } from 'express';
import { profileController } from '../controllers/profileController.js';
import { validate, schemas } from '../middleware/validate.js';
import { requireAuth, optionalAuth } from '../middleware/requireAuth.js';

const router = Router();

// Public profile view (no auth required)
router.get('/users/:id', optionalAuth, profileController.getUserById);

// Authenticated profile routes
router.get('/profile', requireAuth, profileController.getProfile);
router.patch('/profile', requireAuth, validate(schemas.updateProfile), profileController.updateProfile);
router.get('/profile/papers', requireAuth, profileController.getMyPapers);
router.get('/profile/requests', requireAuth, profileController.getMyRequests);
router.get('/profile/reports', requireAuth, profileController.getMyReports);

export default router;