// Course model - database operations for courses and departments
import { pool } from '../config/db.js';

export async function createDepartment({ name, code }) {
  const result = await pool.query(
    `INSERT INTO departments (name, code) VALUES ($1, $2)
     RETURNING id, name, code, created_at`,
    [name, code.toUpperCase()]
  );
  return result.rows[0];
}

export async function getDepartments() {
  const result = await pool.query(
    `SELECT id, name, code, created_at FROM departments ORDER BY name`
  );
  return result.rows;
}

export async function getDepartmentById(id) {
  const result = await pool.query(
    `SELECT id, name, code, created_at FROM departments WHERE id = $1`,
    [id]
  );
  return result.rows[0] || null;
}

export async function createCourse({ departmentId, code, title }) {
  const result = await pool.query(
    `INSERT INTO courses (department_id, code, title) VALUES ($1, $2, $3)
     RETURNING id, department_id, code, title, code_normalized, created_at`,
    [departmentId, code, title]
  );
  return result.rows[0];
}

export async function getCourses({ departmentId, search, page = 1, limit = 50 }) {
  const conditions = [];
  const values = [];
  let paramIndex = 1;

  if (departmentId) {
    conditions.push(`c.department_id = $${paramIndex++}`);
    values.push(departmentId);
  }

  if (search) {
    conditions.push(`(c.code ILIKE $${paramIndex} OR c.title ILIKE $${paramIndex})`);
    values.push(`%${search}%`);
    paramIndex++;
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  // Get total count
  const countResult = await pool.query(
    `SELECT COUNT(*) FROM courses c ${whereClause}`,
    values
  );
  const total = parseInt(countResult.rows[0].count, 10);

  // Get paginated results
  values.push(limit, (page - 1) * limit);
  const result = await pool.query(
    `SELECT c.id, c.department_id, c.code, c.title, c.code_normalized, c.created_at,
            d.name as department_name, d.code as department_code
     FROM courses c
     JOIN departments d ON c.department_id = d.id
     ${whereClause}
     ORDER BY c.code
     LIMIT $${paramIndex++} OFFSET $${paramIndex++}`,
    values
  );

  return {
    data: result.rows,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getCourseByCodeNormalized(codeNormalized) {
  const result = await pool.query(
    `SELECT c.id, c.department_id, c.code, c.title, c.code_normalized, c.created_at,
            d.name as department_name, d.code as department_code
     FROM courses c
     JOIN departments d ON c.department_id = d.id
     WHERE c.code_normalized = $1`,
    [codeNormalized.toUpperCase()]
  );
  return result.rows[0] || null;
}

export async function getCourseById(id) {
  const result = await pool.query(
    `SELECT c.id, c.department_id, c.code, c.title, c.code_normalized, c.created_at,
            d.name as department_name, d.code as department_code
     FROM courses c
     JOIN departments d ON c.department_id = d.id
     WHERE c.id = $1`,
    [id]
  );
  return result.rows[0] || null;
}

export async function getCoursePaperCounts(courseId) {
  const result = await pool.query(
    `SELECT
       COUNT(*) FILTER (WHERE status = 'published') AS published_count,
       COUNT(*) FILTER (WHERE status = 'flagged') AS flagged_count,
       COUNT(*) FILTER (WHERE status = 'removed') AS removed_count
     FROM papers WHERE course_id = $1`,
    [courseId]
  );
  return result.rows[0];
}