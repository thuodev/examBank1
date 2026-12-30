// Paper request routes
import { Router } from 'express';
import { requestController } from '../controllers/requestController.js';
import { validate, schemas } from '../middleware/validate.js';
import { requireAuth, optionalAuth } from '../middleware/requireAuth.js';

const router = Router();

router.get('/requests', optionalAuth, requestController.getRequests);
router.post('/requests', requireAuth, validate(schemas.createRequest), requestController.createRequest);
router.get('/requests/:id', optionalAuth, validate(schemas.requestParams, 'params'), requestController.getRequestById);
router.put('/requests/:id/vote', requireAuth, validate(schemas.requestParams, 'params'), requestController.voteRequest);
router.delete('/requests/:id/vote', requireAuth, validate(schemas.requestParams, 'params'), requestController.unvoteRequest);
router.get('/requests/user/me', requireAuth, requestController.getMyRequests);

export default router;