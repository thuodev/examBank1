// Department and Course controller
import { getDepartments, createDepartment, getCourses, getCourseByCodeNormalized, getCoursePaperCounts, createCourse } from '../models/course.js';
import { NotFoundError, AuthorizationError } from '../middleware/errorHandler.js';

export const courseController = {
  // Departments
  async getDepartments(req, res, next) {
    try {
      const departments = await getDepartments();
      res.json({ departments });
    } catch (err) {
      next(err);
    }
  },

  async createDepartment(req, res, next) {
    try {
      // Only admins can create departments (checked by requireRole middleware)
      const { name, code } = req.body;
      const department = await createDepartment({ name, code });
      res.status(201).json({ department });
    } catch (err) {
      next(err);
    }
  },

  // Courses
  async getCourses(req, res, next) {
    try {
      const { departmentId, search, page, limit } = req.query;
      const parsedLimit = Math.min(Math.max(parseInt(limit, 10) || 100, 1), 200);
      const result = await getCourses({
        departmentId,
        search,
        page: parseInt(page, 10) || 1,
        limit: parsedLimit,
      });
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async getCourseByCode(req, res, next) {
    try {
      const { code } = req.params;
      // Normalize the code the same way the database does
      const codeNormalized = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
      const course = await getCourseByCodeNormalized(codeNormalized);

      if (!course) {
        throw new NotFoundError('Course');
      }

      const paperCounts = await getCoursePaperCounts(course.id);
      res.json({ course, paperCounts });
    } catch (err) {
      next(err);
    }
  },

  async createCourse(req, res, next) {
    try {
      // Signed in users can create courses
      const { departmentId, code, title } = req.body;
      const course = await createCourse({ departmentId, code, title });
      res.status(201).json({ course });
    } catch (err) {
      next(err);
    }
  },
};