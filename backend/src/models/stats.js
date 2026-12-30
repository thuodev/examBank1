// Stats model - database operations for statistics and leaderboard
import { pool } from '../config/db.js';

export async function getGlobalStats() {
  const result = await pool.query(
    `SELECT
       (SELECT COUNT(*) FROM users WHERE role = 'student') AS total_students,
       (SELECT COUNT(*) FROM departments) AS total_departments,
       (SELECT COUNT(*) FROM courses) AS total_courses,
       (SELECT COUNT(*) FROM papers WHERE status = 'published') AS total_papers,
       (SELECT COUNT(*) FROM papers WHERE status = 'flagged') AS flagged_papers,
       (SELECT COUNT(*) FROM paper_requests WHERE status = 'open') AS open_requests,
       (SELECT COALESCE(SUM(download_count), 0) FROM papers WHERE status = 'published') AS total_downloads,
       (SELECT COALESCE(SUM(upvote_count), 0) FROM papers WHERE status = 'published') AS total_upvotes`
  );
  return result.rows[0];
}

export async function getLeaderboard({ limit = 10 }) {
  const result = await pool.query(
    `SELECT
       u.id,
       u.display_name,
       u.department_id,
       d.name as department_name,
       d.code as department_code,
       COUNT(p.id) FILTER (WHERE p.status = 'published') AS uploads,
       COALESCE(SUM(p.upvote_count) FILTER (WHERE p.status = 'published'), 0) AS total_upvotes,
       COALESCE(SUM(p.download_count) FILTER (WHERE p.status = 'published'), 0) AS total_downloads
     FROM users u
     LEFT JOIN papers p ON u.id = p.uploader_id
     LEFT JOIN departments d ON u.department_id = d.id
     WHERE u.role = 'student'
     GROUP BY u.id, u.display_name, u.department_id, d.name, d.code
     HAVING COUNT(p.id) FILTER (WHERE p.status = 'published') > 0
     ORDER BY total_upvotes DESC, total_downloads DESC, uploads DESC
     LIMIT $1`,
    [limit]
  );
  return result.rows;
}

export async function getDepartmentStats(departmentId) {
  const result = await pool.query(
    `SELECT
       (SELECT COUNT(*) FROM users WHERE department_id = $1 AND role = 'student') AS students,
       (SELECT COUNT(*) FROM courses WHERE department_id = $1) AS courses,
       (SELECT COUNT(*) FROM papers p
        JOIN courses c ON p.course_id = c.id
        WHERE c.department_id = $1 AND p.status = 'published') AS papers,
       (SELECT COALESCE(SUM(p.download_count), 0) FROM papers p
        JOIN courses c ON p.course_id = c.id
        WHERE c.department_id = $1 AND p.status = 'published') AS downloads,
       (SELECT COALESCE(SUM(p.upvote_count), 0) FROM papers p
        JOIN courses c ON p.course_id = c.id
        WHERE c.department_id = $1 AND p.status = 'published') AS upvotes`,
    [departmentId]
  );
  return result.rows[0];
}

export async function getCourseStats(courseId) {
  const result = await pool.query(
    `SELECT
       COUNT(*) FILTER (WHERE status = 'published') AS published_papers,
       COUNT(*) FILTER (WHERE status = 'flagged') AS flagged_papers,
       COUNT(*) FILTER (WHERE status = 'removed') AS removed_papers,
       COALESCE(SUM(download_count) FILTER (WHERE status = 'published'), 0) AS total_downloads,
       COALESCE(SUM(upvote_count) FILTER (WHERE status = 'published'), 0) AS total_upvotes,
       COUNT(DISTINCT year) AS years_available,
       COUNT(DISTINCT exam_type) AS exam_types_available
     FROM papers WHERE course_id = $1`,
    [courseId]
  );
  return result.rows[0];
}