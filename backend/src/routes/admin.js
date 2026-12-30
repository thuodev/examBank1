// Admin routes
import { Router } from 'express';
import { adminController } from '../controllers/adminController.js';
import { validate, schemas } from '../middleware/validate.js';
import { requireAuth, requireRole } from '../middleware/requireAuth.js';

const router = Router();

// All admin routes require moderator or admin role
router.use(requireAuth, requireRole('moderator', 'admin'));

router.get('/flagged', adminController.getFlaggedPapers);
router.patch('/papers/:id', validate(schemas.adminPaperAction), adminController.moderatePaper);
router.get('/stats', adminController.getAdminStats);

export default router;