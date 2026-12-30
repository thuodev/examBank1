// Centralized error handler middleware

export class AppError extends Error {
  constructor(message, statusCode, code = null, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  constructor(details) {
    super('Validation failed', 400, 'VALIDATION_ERROR', details);
  }
}

export class AuthenticationError extends AppError {
  constructor(message = 'Authentication required') {
    super(message, 401, 'AUTHENTICATION_ERROR');
  }
}

export class AuthorizationError extends AppError {
  constructor(message = 'Insufficient permissions') {
    super(message, 403, 'AUTHORIZATION_ERROR');
  }
}

export class NotFoundError extends AppError {
  constructor(resource = 'Resource') {
    super(`${resource} not found`, 404, 'NOT_FOUND');
  }
}

export class ConflictError extends AppError {
  constructor(message, details = null) {
    super(message, 409, 'CONFLICT', details);
  }
}

export class RateLimitError extends AppError {
  constructor(message = 'Too many requests') {
    super(message, 429, 'RATE_LIMIT_EXCEEDED');
  }
}

export function errorHandler(err, req, res, next) {
  console.error('Error:', {
    message: err.message,
    code: err.code,
    statusCode: err.statusCode,
    stack: env.nodeEnv === 'development' ? err.stack : undefined,
    path: req.path,
    method: req.method,
  });

  // Joi validation errors
  if (err.name === 'ValidationError' && err.details) {
    return res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: 'Validation failed',
      details: err.details.map(d => ({
        field: d.path.join('.'),
        message: d.message,
      })),
    });
  }

  // PostgreSQL unique constraint violations
  if (err.code === '23505') {
    const constraint = err.constraint;
    let message = 'Duplicate entry';
    let details = null;

    if (constraint === 'users_email_key') {
      message = 'Email already registered';
    } else if (constraint === 'courses_code_normalized_key') {
      message = 'Course code already exists';
    } else if (constraint === 'papers_file_key_key') {
      message = 'File already uploaded';
    } else if (constraint === 'papers_file_hash_key') {
      message = 'Duplicate paper detected';
      details = { existingPaperId: err.detail?.match(/Key \(file_hash\)=\(([^)]+)\)/)?.[1] };
    } else if (constraint === 'paper_reports_paper_id_reporter_id_key') {
      message = 'You have already reported this paper';
    }

    return res.status(409).json({
      error: 'CONFLICT',
      message,
      details,
    });
  }

  // PostgreSQL foreign key violations
  if (err.code === '23503') {
    return res.status(400).json({
      error: 'INVALID_REFERENCE',
      message: 'Referenced resource does not exist',
    });
  }

  // Operational errors (known errors)
  if (err.isOperational) {
    return res.status(err.statusCode).json({
      error: err.code,
      message: err.message,
      details: err.details,
    });
  }

  // Unknown errors
  return res.status(500).json({
    error: 'INTERNAL_ERROR',
    message: env.nodeEnv === 'development' ? err.message : 'An unexpected error occurred',
  });
}

import { env } from '../config/env.js';