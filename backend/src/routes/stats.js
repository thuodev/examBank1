// Stats routes
import { Router } from 'express';
import { statsController } from '../controllers/statsController.js';
import { optionalAuth } from '../middleware/requireAuth.js';

const router = Router();

router.get('/stats', optionalAuth, statsController.getGlobalStats);
router.get('/leaderboard', optionalAuth, statsController.getLeaderboard);
router.get('/stats/department/:id', optionalAuth, statsController.getDepartmentStats);
router.get('/stats/course/:id', optionalAuth, statsController.getCourseStats);

export default router;