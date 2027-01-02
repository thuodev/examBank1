// Auth controller
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import {
  createUser,
  findUserByEmail,
  verifyPassword,
  getUserStats,
  createPasswordResetToken,
  consumePasswordResetToken,
} from '../models/user.js';
import { sendPasswordResetEmail } from '../services/emailService.js';
import { env } from '../config/env.js';
import { AppError, AuthenticationError, ConflictError } from '../middleware/errorHandler.js';

function getPrimaryFrontendUrl() {
  return env.frontendUrl
    .split(',')
    .map((u) => u.trim().replace(/\/+$/, ''))
    .find(Boolean);
}

function hashResetToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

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

  async forgotPassword(req, res, next) {
    try {
      const { email } = req.body;
      const normalizedEmail = email.trim().toLowerCase();
      const genericMessage =
        "If an account with that email exists, we've sent a password reset link.";

      const user = await findUserByEmail(normalizedEmail);
      if (!user) {
        return res.json({ message: genericMessage });
      }

      const rawToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = hashResetToken(rawToken);
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

      await createPasswordResetToken(user.id, tokenHash, expiresAt);

      const frontendUrl = getPrimaryFrontendUrl();
      const resetUrl = `${frontendUrl}/reset-password?token=${encodeURIComponent(rawToken)}`;

      await sendPasswordResetEmail({
        to: user.email,
        displayName: user.display_name,
        resetUrl,
      });

      res.json({ message: genericMessage });
    } catch (err) {
      next(err);
    }
  },

  async resetPassword(req, res, next) {
    try {
      const { token, password } = req.body;
      const tokenHash = hashResetToken(token);

      const userId = await consumePasswordResetToken(tokenHash, password);
      if (!userId) {
        throw new AppError(
          'This password reset link is invalid or has expired. Please request a new one.',
          400,
          'INVALID_RESET_TOKEN'
        );
      }

      res.json({
        message: 'Password reset successfully. You can now sign in with your new password.',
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