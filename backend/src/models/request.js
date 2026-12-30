// Paper request model - database operations for paper requests
import { pool } from '../config/db.js';

export async function createRequest({ courseId, requesterId, year, examType }) {
  const result = await pool.query(
    `INSERT INTO paper_requests (course_id, requester_id, year, exam_type)
     VALUES ($1, $2, $3, $4)
     RETURNING id, course_id, requester_id, year, exam_type, status, fulfilled_paper_id, upvote_count, created_at`,
    [courseId, requesterId, year, examType]
  );
  return result.rows[0];
}

export async function getRequests(filters = {}) {
  const { courseId, status, page = 1, limit = 20, sort = 'newest' } = filters;

  const conditions = [];
  const values = [];
  let paramIndex = 1;

  if (courseId) {
    conditions.push(`pr.course_id = $${paramIndex++}`);
    values.push(courseId);
  }
  if (status) {
    conditions.push(`pr.status = $${paramIndex++}`);
    values.push(status);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  let orderBy = 'pr.created_at DESC';
  switch (sort) {
    case 'oldest':
      orderBy = 'pr.created_at ASC';
      break;
    case 'most_upvoted':
      orderBy = 'pr.upvote_count DESC, pr.created_at DESC';
      break;
    default:
      orderBy = 'pr.created_at DESC';
  }

  // Get total count
  const countResult = await pool.query(
    `SELECT COUNT(*) FROM paper_requests pr ${whereClause}`,
    values
  );
  const total = parseInt(countResult.rows[0].count, 10);

  // Get paginated results
  values.push(limit, (page - 1) * limit);
  const result = await pool.query(
    `SELECT pr.id, pr.course_id, pr.requester_id, pr.year, pr.exam_type, pr.status,
            pr.fulfilled_paper_id, pr.upvote_count, pr.created_at, pr.updated_at,
            c.code as course_code, c.title as course_title, c.code_normalized,
            d.name as department_name, d.code as department_code,
            u.display_name as requester_name
     FROM paper_requests pr
     JOIN courses c ON pr.course_id = c.id
     JOIN departments d ON c.department_id = d.id
     JOIN users u ON pr.requester_id = u.id
     ${whereClause}
     ORDER BY ${orderBy}
     LIMIT $${paramIndex++} OFFSET $${paramIndex++}`,
    values
  );

  return {
    data: result.rows,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export async function getRequestById(id) {
  const result = await pool.query(
    `SELECT pr.id, pr.course_id, pr.requester_id, pr.year, pr.exam_type, pr.status,
            pr.fulfilled_paper_id, pr.upvote_count, pr.created_at, pr.updated_at,
            c.code as course_code, c.title as course_title, c.code_normalized,
            d.name as department_name, d.code as department_code,
            u.display_name as requester_name
     FROM paper_requests pr
     JOIN courses c ON pr.course_id = c.id
     JOIN departments d ON c.department_id = d.id
     JOIN users u ON pr.requester_id = u.id
     WHERE pr.id = $1`,
    [id]
  );
  return result.rows[0] || null;
}

export async function voteRequest(requestId, userId) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Check if already voted
    const existing = await client.query(
      `SELECT 1 FROM request_votes WHERE request_id = $1 AND user_id = $2`,
      [requestId, userId]
    );

    if (existing.rows.length > 0) {
      throw new Error('ALREADY_VOTED');
    }

    // Insert vote (trigger will increment upvote_count)
    await client.query(
      `INSERT INTO request_votes (request_id, user_id) VALUES ($1, $2)`,
      [requestId, userId]
    );

    await client.query('COMMIT');
    return { success: true };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function unvoteRequest(requestId, userId) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const result = await client.query(
      `DELETE FROM request_votes WHERE request_id = $1 AND user_id = $2`,
      [requestId, userId]
    );

    if (result.rowCount === 0) {
      throw new Error('NOT_VOTED');
    }

    await client.query('COMMIT');
    return { success: true };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function hasUserVotedRequest(requestId, userId) {
  const result = await pool.query(
    `SELECT 1 FROM request_votes WHERE request_id = $1 AND user_id = $2`,
    [requestId, userId]
  );
  return result.rows.length > 0;
}

export async function getRequestsByRequester(requesterId, { page = 1, limit = 20 }) {
  const values = [requesterId, limit, (page - 1) * limit];
  const result = await pool.query(
    `SELECT pr.id, pr.course_id, pr.requester_id, pr.year, pr.exam_type, pr.status,
            pr.fulfilled_paper_id, pr.upvote_count, pr.created_at, pr.updated_at,
            c.code as course_code, c.title as course_title, c.code_normalized,
            d.name as department_name, d.code as department_code
     FROM paper_requests pr
     JOIN courses c ON pr.course_id = c.id
     JOIN departments d ON c.department_id = d.id
     WHERE pr.requester_id = $1
     ORDER BY pr.created_at DESC
     LIMIT $2 OFFSET $3`,
    values
  );

  const countResult = await pool.query(
    `SELECT COUNT(*) FROM paper_requests WHERE requester_id = $1`,
    [requesterId]
  );
  const total = parseInt(countResult.rows[0].count, 10);

  return {
    data: result.rows,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}