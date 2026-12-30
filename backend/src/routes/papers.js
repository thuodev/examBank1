// Paper routes
import { Router } from 'express';
import { paperController } from '../controllers/paperController.js';
import { validate, schemas } from '../middleware/validate.js';
import { requireAuth, optionalAuth } from '../middleware/requireAuth.js';

const router = Router();

// Public paper endpoints (with optional auth for vote/report status)
router.get('/papers', optionalAuth, paperController.getPapers);
router.get('/papers/meta/years', paperController.getYears);
router.get('/papers/meta/exam-types', paperController.getExamTypes);
router.get('/papers/:id', optionalAuth, validate(schemas.paperParams, 'params'), paperController.getPaperById);
router.get('/papers/:id/view', optionalAuth, validate(schemas.paperParams, 'params'), paperController.viewPaper);

// Authenticated paper endpoints
router.post('/papers/upload-url', requireAuth, validate(schemas.uploadUrl), paperController.getUploadUrl);
router.post('/papers', requireAuth, validate(schemas.createPaper), paperController.createPaper);
router.post('/papers/:id/download', optionalAuth, validate(schemas.paperParams, 'params'), paperController.downloadPaper);
router.post('/papers/:id/view', optionalAuth, validate(schemas.paperParams, 'params'), paperController.viewPaper);
router.put('/papers/:id/vote', requireAuth, validate(schemas.paperParams, 'params'), paperController.votePaper);
router.delete('/papers/:id/vote', requireAuth, validate(schemas.paperParams, 'params'), paperController.unvotePaper);
router.post('/papers/:id/reports', requireAuth, validate(schemas.reportPaper), paperController.reportPaper);
router.delete('/papers/:id', requireAuth, validate(schemas.paperParams, 'params'), paperController.deletePaper);

// User's own papers
router.get('/papers/user/me', requireAuth, paperController.getMyPapers);

export default router;