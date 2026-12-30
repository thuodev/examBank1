// Department and Course routes
import { Router } from 'express';
import { courseController } from '../controllers/courseController.js';
import { validate, schemas } from '../middleware/validate.js';
import { requireAuth, requireRole } from '../middleware/requireAuth.js';

const router = Router();

// Departments
router.get('/departments', courseController.getDepartments);
router.post('/departments', requireAuth, requireRole('admin'), validate(schemas.createDepartment), courseController.createDepartment);

// Courses
router.get('/courses', courseController.getCourses);
router.get('/courses/:code', validate(schemas.courseParams, 'params'), courseController.getCourseByCode);
router.post('/courses', requireAuth, validate(schemas.createCourse), courseController.createCourse);

export default router;