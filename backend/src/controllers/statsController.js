// Stats controller
import { getGlobalStats, getLeaderboard, getDepartmentStats, getCourseStats } from '../models/stats.js';
import { getDepartmentById, getCourseById } from '../models/course.js';

export const statsController = {
  // GET /api/stats - Global stats
  async getGlobalStats(req, res, next) {
    try {
      const stats = await getGlobalStats();
      res.json({ stats });
    } catch (err) {
      next(err);
    }
  },

  // GET /api/leaderboard - Top contributors
  async getLeaderboard(req, res, next) {
    try {
      const limit = parseInt(req.query.limit, 10) || 10;
      const leaderboard = await getLeaderboard({ limit });
      res.json({ leaderboard });
    } catch (err) {
      next(err);
    }
  },

  // GET /api/stats/department/:id - Department stats
  async getDepartmentStats(req, res, next) {
    try {
      const { id } = req.params;
      const department = await getDepartmentById(id);
      if (!department) {
        return res.status(404).json({ error: 'NOT_FOUND', message: 'Department not found' });
      }
      const stats = await getDepartmentStats(id);
      res.json({ department, stats });
    } catch (err) {
      next(err);
    }
  },

  // GET /api/stats/course/:id - Course stats
  async getCourseStats(req, res, next) {
    try {
      const { id } = req.params;
      const course = await getCourseById(id);
      if (!course) {
        return res.status(404).json({ error: 'NOT_FOUND', message: 'Course not found' });
      }
      const stats = await getCourseStats(id);
      res.json({ course, stats });
    } catch (err) {
      next(err);
    }
  },
};