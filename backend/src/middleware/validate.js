// Joi validation middleware
import Joi from 'joi';
import { ValidationError } from './errorHandler.js';

export function validate(schema, property = 'body') {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[property], {
      abortEarly: false,
      stripUnknown: true,
      convert: true,
    });

    if (error) {
      throw new ValidationError(error.details);
    }

    req[property] = value;
    next();
  };
}

// Common validation schemas
export const schemas = {
  // Auth
  register: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().min(8).max(128).pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/).required()
      .messages({
        'string.pattern.base': 'Password must contain at least one uppercase letter, one lowercase letter, and one number',
      }),
    displayName: Joi.string().min(2).max(100).required(),
    departmentId: Joi.string().uuid().optional(),
  }),

  login: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required(),
  }),

  forgotPassword: Joi.object({
    email: Joi.string().email().required(),
  }),

  resetPassword: Joi.object({
    token: Joi.string().min(32).max(256).required(),
    password: Joi.string().min(8).max(128).pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/).required()
      .messages({
        'string.pattern.base': 'Password must contain at least one uppercase letter, one lowercase letter, and one number',
      }),
  }),

  // Departments
  createDepartment: Joi.object({
    name: Joi.string().min(2).max(100).required(),
    code: Joi.string().min(2).max(20).pattern(/^[A-Z0-9]+$/).required(),
  }),

  // Courses
  createCourse: Joi.object({
    departmentId: Joi.string().uuid().required(),
    code: Joi.string().min(2).max(20).required(),
    title: Joi.string().min(2).max(200).required(),
  }),

  courseParams: Joi.object({
    code: Joi.string().required(),
  }),

  // Papers
  uploadUrl: Joi.object({
    fileName: Joi.string().min(1).max(255).required(),
    contentType: Joi.string().valid('application/pdf').required(),
    fileSize: Joi.number().integer().min(1).max(25 * 1024 * 1024).required(),
  }),

  createPaper: Joi.object({
    courseId: Joi.string().uuid().required(),
    year: Joi.number().integer().min(2000).max(new Date().getFullYear() + 1).required(),
    examType: Joi.string().valid('CAT', 'Main', 'Supplementary', 'Other').required(),
    hasSolutions: Joi.boolean().default(false),
    fileKey: Joi.string().min(1).max(500).required(),
    fileHash: Joi.string().length(64).pattern(/^[a-f0-9]+$/).required(),
    requestId: Joi.string().uuid().optional(),
  }),

  paperParams: Joi.object({
    id: Joi.string().uuid().required(),
  }),

  paperQuery: Joi.object({
    courseId: Joi.string().uuid().optional(),
    year: Joi.number().integer().min(2000).max(new Date().getFullYear() + 1).optional(),
    examType: Joi.string().valid('CAT', 'Main', 'Supplementary', 'Other').optional(),
    hasSolutions: Joi.boolean().optional(),
    uploaderId: Joi.string().uuid().optional(),
    status: Joi.string().valid('published', 'flagged', 'removed').optional(),
    search: Joi.string().max(200).optional(),
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(50).default(20),
    sort: Joi.string().valid('newest', 'oldest', 'most_downloaded', 'most_upvoted').default('newest'),
  }),

  // Paper actions
  votePaper: Joi.object({
    paperId: Joi.string().uuid().required(),
  }),

  reportPaper: Joi.object({
    paperId: Joi.string().uuid().required(),
    reason: Joi.string().min(10).max(500).required(),
  }),

  // Requests
  createRequest: Joi.object({
    courseId: Joi.string().uuid().required(),
    year: Joi.number().integer().min(2000).max(new Date().getFullYear() + 1).required(),
    examType: Joi.string().valid('CAT', 'Main', 'Supplementary', 'Other').required(),
  }),

  requestParams: Joi.object({
    id: Joi.string().uuid().required(),
  }),

  requestQuery: Joi.object({
    courseId: Joi.string().uuid().optional(),
    status: Joi.string().valid('open', 'fulfilled', 'closed').optional(),
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(50).default(20),
    sort: Joi.string().valid('newest', 'oldest', 'most_upvoted').default('newest'),
  }),

  voteRequest: Joi.object({
    requestId: Joi.string().uuid().required(),
  }),

  // Profile
  updateProfile: Joi.object({
    displayName: Joi.string().min(2).max(100).optional(),
    departmentId: Joi.string().uuid().optional(),
    currentPassword: Joi.string().optional(),
    newPassword: Joi.string().min(8).max(128).pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/).optional(),
  }).min(1).messages({
    'object.min': 'At least one field must be provided',
  }).custom((value, helpers) => {
    if (value.currentPassword && !value.newPassword) {
      return helpers.error('any.custom', { message: 'newPassword is required when currentPassword is provided' });
    }
    if (!value.currentPassword && value.newPassword) {
      return helpers.error('any.custom', { message: 'currentPassword is required when newPassword is provided' });
    }
    return value;
  }),

  // Admin
  adminPaperAction: Joi.object({
    id: Joi.string().uuid().required(),
    action: Joi.string().valid('publish', 'remove', 'unflag').required(),
  }),
};