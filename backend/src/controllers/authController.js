// Auth controller
import jwt from 'jsonwebtoken';
import { createUser, findUserByEmail, verifyPassword, getUserStats } from '../models/user.js';
import { env } from '../config/env.js';
import { AuthenticationError, ConflictError } from '../middleware/errorHandler.js';

export const authController = {
  async register(req, res, next) {
    try {
      const { email, password, displayName, departmentId } = req.body;

      // Check if user already exists
      const existing = await findUserByEmail(email);
      if (existing) {
        throw new ConflictError('Email already registered');
      }

      const user = await createUser({
        email,
        password,
        displayName,
        departmentId,
        role: 'student',
      });

      const token = jwt.sign(
        { sub: user.id, email: user.email, role: user.role },
        env.jwtSecret,
        { expiresIn: env.jwtExpiresIn }
      );

      res.status(201).json({
        user: {
          id: user.id,
          email: user.email,
          displayName: user.display_name,
          departmentId: user.department_id,
          role: user.role,
        },
        token,
      });
    } catch (err) {
      next(err);
    }
  },

  async login(req, res, next) {
    try {
      const { email, password } = req.body;

      const user = await findUserByEmail(email);
      if (!user) {
        throw new AuthenticationError('Invalid email or password');
      }

      const valid = await verifyPassword(user, password);
      if (!valid) {
        throw new AuthenticationError('Invalid email or password');
      }

      const token = jwt.sign(
        { sub: user.id, email: user.email, role: user.role },
        env.jwtSecret,
        { expiresIn: env.jwtExpiresIn }
      );

      res.json({
        user: {
          id: user.id,
          email: user.email,
          displayName: user.display_name,
          departmentId: user.department_id,
          role: user.role,
        },
        token,
      });
    } catch (err) {
      next(err);
    }
  },

  async me(req, res, next) {
    try {
      // req.user is set by requireAuth middleware
      const user = req.user;
      const stats = await getUserStats(user.id);

      res.json({
        user: {
          id: user.id,
          email: user.email,
          displayName: user.display_name,
          departmentId: user.department_id,
          role: user.role,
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