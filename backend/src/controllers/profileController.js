// Profile controller
import {
  findUserById,
  updateUser,
  getUserStats,
} from '../models/user.js';
import { getPapersByUploader } from '../models/paper.js';
import { getRequestsByRequester } from '../models/request.js';
import { getUserReports } from '../models/report.js';
import { NotFoundError, AuthenticationError } from '../middleware/errorHandler.js';
import bcrypt from 'bcrypt';

export const profileController = {
  // GET /api/profile - Get current user's profile
  async getProfile(req, res, next) {
    try {
      const user = await findUserById(req.user.id);
      if (!user) {
        throw new NotFoundError('User');
      }

      const stats = await getUserStats(user.id);

      res.json({
        user: {
          id: user.id,
          email: user.email,
          displayName: user.display_name,
          departmentId: user.department_id,
          role: user.role,
          createdAt: user.created_at,
        },
        stats: {
          uploads: parseInt(stats.uploads, 10),
          totalUpvotes: parseInt(stats.total_upvotes, 10),
          totalDownloads: parseInt(stats.total_downloads, 10),
        },
      });
    } catch (err) {
      next(err);
    }
  },

  // PATCH /api/profile - Update profile
  async updateProfile(req, res, next) {
    try {
      const { displayName, departmentId, currentPassword, newPassword } = req.body;

      const user = await findUserById(req.user.id);
      if (!user) {
        throw new NotFoundError('User');
      }

      // Handle password change
      let passwordHash = user.password_hash;
      if (currentPassword && newPassword) {
        const valid = await bcrypt.compare(currentPassword, user.password_hash);
        if (!valid) {
          throw new AuthenticationError('Current password is incorrect');
        }
        passwordHash = await bcrypt.hash(newPassword, 10);
      }

      const updated = await updateUser(req.user.id, {
        displayName,
        departmentId,
        passwordHash: passwordHash !== user.password_hash ? passwordHash : undefined,
      });

      res.json({
        user: {
          id: updated.id,
          email: updated.email,
          displayName: updated.display_name,
          departmentId: updated.department_id,
          role: updated.role,
        },
      });
    } catch (err) {
      next(err);
    }
  },

  // GET /api/profile/papers - Get user's papers (alias for papers/user/me)
  async getMyPapers(req, res, next) {
    try {
      const page = parseInt(req.query.page, 10) || 1;
      const limit = parseInt(req.query.limit, 10) || 20;
      const result = await getPapersByUploader(req.user.id, { page, limit });
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  // GET /api/profile/requests - Get user's requests (alias for requests/user/me)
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

  // GET /api/profile/reports - Get user's reports
  async getMyReports(req, res, next) {
    try {
      const reports = await getUserReports(req.user.id);
      res.json({ reports });
    } catch (err) {
      next(err);
    }
  },

  // GET /api/users/:id - Get public user profile
  async getUserById(req, res, next) {
    try {
      const { id } = req.params;
      const user = await findUserById(id);
      if (!user) {
        throw new NotFoundError('User');
      }

      const stats = await getUserStats(user.id);

      res.json({
        user: {
          id: user.id,
          displayName: user.display_name,
          departmentId: user.department_id,
          role: user.role,
          createdAt: user.created_at,
        },
        stats: {
          uploads: parseInt(stats.uploads, 10),
          totalUpvotes: parseInt(stats.total_upvotes, 10),
          totalDownloads: parseInt(stats.total_downloads, 10),
        },
      });
    } catch (err) {
      next(err);
    }
  },
};