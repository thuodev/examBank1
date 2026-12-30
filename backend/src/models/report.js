// Report model - database operations for paper reports
import { pool } from '../config/db.js';

export async function createReport({ paperId, reporterId, reason }) {
  const result = await pool.query(
    `INSERT INTO paper_reports (paper_id, reporter_id, reason)
     VALUES ($1, $2, $3)
     RETURNING id, paper_id, reporter_id, reason, resolved, created_at`,
    [paperId, reporterId, reason]
  );
  return result.rows[0];
}

export async function getReportsByPaper(paperId) {
  const result = await pool.query(
    `SELECT pr.id, pr.paper_id, pr.reporter_id, pr.reason, pr.resolved, pr.created_at,
            u.display_name as reporter_name
     FROM paper_reports pr
     JOIN users u ON pr.reporter_id = u.id
     WHERE pr.paper_id = $1
     ORDER BY pr.created_at DESC`,
    [paperId]
  );
  return result.rows;
}

export async function getUnresolvedReportCount(paperId) {
  const result = await pool.query(
    `SELECT COUNT(*) FROM paper_reports WHERE paper_id = $1 AND resolved = FALSE`,
    [paperId]
  );
  return parseInt(result.rows[0].count, 10);
}

export async function hasUserReportedPaper(paperId, userId) {
  const result = await pool.query(
    `SELECT 1 FROM paper_reports WHERE paper_id = $1 AND reporter_id = $2`,
    [paperId, userId]
  );
  return result.rows.length > 0;
}

export async function resolveReports(paperId) {
  await pool.query(
    `UPDATE paper_reports SET resolved = TRUE WHERE paper_id = $1 AND resolved = FALSE`,
    [paperId]
  );
}

export async function getUserReports(userId) {
  const result = await pool.query(
    `SELECT pr.id, pr.paper_id, pr.reason, pr.resolved, pr.created_at,
            p.file_key, p.year, p.exam_type,
            c.code as course_code, c.title as course_title
     FROM paper_reports pr
     JOIN papers p ON pr.paper_id = p.id
     JOIN courses c ON p.course_id = c.id
     WHERE pr.reporter_id = $1
     ORDER BY pr.created_at DESC`,
    [userId]
  );
  return result.rows;
}