// Paper request controller
import {
  createRequest,
  getRequests,
  getRequestById,
  voteRequest,
  unvoteRequest,
  getRequestsByRequester,
  hasUserVotedRequest,
} from '../models/request.js';
import { NotFoundError, AuthorizationError, ConflictError } from '../middleware/errorHandler.js';

export const requestController = {
  // GET /api/requests - List requests
  async getRequests(req, res, next) {
    try {
      const filters = {
        courseId: req.query.courseId,
        status: req.query.status,
        page: parseInt(req.query.page, 10) || 1,
        limit: parseInt(req.query.limit, 10) || 20,
        sort: req.query.sort || 'newest',
      };
      const result = await getRequests(filters);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  // POST /api/requests - Create request
  async createRequest(req, res, next) {
    try {
      const { courseId, year, examType } = req.body;
      const request = await createRequest({
        courseId,
        requesterId: req.user.id,
        year,
        examType,
      });
      res.status(201).json({ request });
    } catch (err) {
      next(err);
    }
  },

  // GET /api/requests/:id - Get request details
  async getRequestById(req, res, next) {
    try {
      const { id } = req.params;
      const request = await getRequestById(id);

      if (!request) {
        throw new NotFoundError('Request');
      }

      let hasVoted = false;
      if (req.user) {
        hasVoted = await hasUserVotedRequest(id, req.user.id);
      }

      res.json({ request, hasVoted });
    } catch (err) {
      next(err);
    }
  },

  // PUT /api/requests/:id/vote - Upvote request
  async voteRequest(req, res, next) {
    try {
      const { id } = req.params;

      const request = await getRequestById(id);
      if (!request) {
        throw new NotFoundError('Request');
      }

      try {
        await voteRequest(id, req.user.id);
      } catch (err) {
        if (err.message === 'ALREADY_VOTED') {
          throw new ConflictError('Already voted');
        }
        throw err;
      }

      res.json({ success: true });
    } catch (err) {
      next(err);
    }
  },

  // DELETE /api/requests/:id/vote - Remove upvote
  async unvoteRequest(req, res, next) {
    try {
      const { id } = req.params;

      const request = await getRequestById(id);
      if (!request) {
        throw new NotFoundError('Request');
      }

      try {
        await unvoteRequest(id, req.user.id);
      } catch (err) {
        if (err.message === 'NOT_VOTED') {
          throw new ConflictError('Not voted');
        }
        throw err;
      }

      res.json({ success: true });
    } catch (err) {
      next(err);
    }
  },

  // GET /api/requests/user/me - Get current user's requests
  async getMyRequests(req, res, next) {
    try {
      const page = parseInt(req.query.page, 10) || 1;
      const limit = parseInt(req.query.limit, 10) || 20;
      const result = await getRequestsByRequester(req.user.id, { page, limit });
      res.json(result);
    } catch (err) {
      next(err);
    }
  },
};