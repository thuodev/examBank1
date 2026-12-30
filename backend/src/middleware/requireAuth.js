// JWT authentication middleware
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { pool } from '../config/db.js';
import { AuthenticationError, AuthorizationError } from './errorHandler.js';

// Simple in-memory cache for optionalAuth (TTL: 30 seconds)
const userCache = new Map();
const CACHE_TTL = 30000;

function getCachedUser(userId) {
  const cached = userCache.get(userId);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.user;
  }
  userCache.delete(userId);
  return null;
}

function setCachedUser(userId, user) {
  userCache.set(userId, { user, timestamp: Date.now() });
}

export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AuthenticationError('Missing or invalid Authorization header');
    }

    const token = authHeader.substring(7);
    let payload;
    try {
      payload = jwt.verify(token, env.jwtSecret);
    } catch (e) {
      throw new AuthenticationError('Invalid or expired token');
    }

    // Fetch user from database to ensure they still exist and get current role
    const result = await pool.query(
      'SELECT id, email, display_name, department_id, role FROM users WHERE id = $1',
      [payload.sub]
    );

    if (result.rows.length === 0) {
      throw new AuthenticationError('User not found');
    }

    req.user = result.rows[0];
    next();
  } catch (err) {
    next(err);
  }
}

export async function optionalAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next();
    }

    const token = authHeader.substring(7);
    let payload;
    try {
      payload = jwt.verify(token, env.jwtSecret);
    } catch (e) {
      return next(); // Invalid token, treat as unauthenticated
    }

    // Check cache first
    const cachedUser = getCachedUser(payload.sub);
    if (cachedUser) {
      req.user = cachedUser;
      return next();
    }

    const result = await pool.query(
      'SELECT id, email, display_name, department_id, role FROM users WHERE id = $1',
      [payload.sub]
    );

    if (result.rows.length > 0) {
      const user = result.rows[0];
      setCachedUser(payload.sub, user);
      req.user = user;
    }
    next();
  } catch (err) {
    next(err);
  }
}

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AuthenticationError());
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AuthorizationError());
    }
    next();
  };
}