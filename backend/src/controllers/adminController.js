// Admin controller
import { getFlaggedPapers, getPaperById, updatePaperStatus } from '../models/paper.js';
import { resolveReports } from '../models/report.js';
import { getUserStats } from '../models/user.js';
import { NotFoundError } from '../middleware/errorHandler.js';

export const adminController = {
  // GET /api/admin/flagged - Get flagged papers
  async getFlaggedPapers(req, res, next) {
    try {
      const page = parseInt(req.query.page, 10) || 1;
      const limit = parseInt(req.query.limit, 10) || 20;
      const result = await getFlaggedPapers({ page, limit });
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  // PATCH /api/admin/papers/:id - Moderate paper (publish, remove, unflag)
  async moderatePaper(req, res, next) {
    try {
      const { id } = req.params;
      const { action } = req.body;

      const paper = await getPaperById(id);
      if (!paper) {
        throw new NotFoundError('Paper');
      }

      let newStatus;
      switch (action) {
        case 'publish':
          newStatus = 'published';
          break;
        case 'remove':
          newStatus = 'removed';
          break;
        case 'unflag':
          newStatus = 'published';
          break;
        default:
          throw new Error('Invalid action');
      }

      const updated = await updatePaperStatus(id, newStatus);

      // If unflagging, resolve all reports
      if (action === 'unflag') {
        await resolveReports(id);
      }

      res.json({ paper: updated });
    } catch (err) {
      next(err);
    }
  },

  // GET /api/admin/stats - Get admin stats
  async getAdminStats(req, res, next) {
    try {
      // This could be expanded with more admin-specific stats
      const stats = await getUserStats(req.user.id);
      res.json(stats);
    } catch (err) {
      next(err);
    }
  },
};