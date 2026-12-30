// Paper model - database operations for papers
import { pool } from '../config/db.js';

export async function createPaper({ courseId, uploaderId, year, examType, hasSolutions, fileKey, fileHash, requestId }) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Insert the paper
    const paperResult = await client.query(
      `INSERT INTO papers (course_id, uploader_id, year, exam_type, has_solutions, file_key, file_hash)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, course_id, uploader_id, year, exam_type, has_solutions, file_key, file_hash, status, download_count, upvote_count, created_at`,
      [courseId, uploaderId, year, examType, hasSolutions, fileKey, fileHash]
    );

    const paper = paperResult.rows[0];

    // If requestId provided, fulfill the request in the same transaction
    if (requestId) {
      await client.query(
        `UPDATE paper_requests
         SET status = 'fulfilled', fulfilled_paper_id = $1, updated_at = now()
         WHERE id = $2 AND requester_id = $3 AND status = 'open'`,
        [paper.id, requestId, uploaderId]
      );
    }

    await client.query('COMMIT');
    return paper;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function getPaperById(id) {
  const result = await pool.query(
    `SELECT p.id, p.course_id, p.uploader_id, p.year, p.exam_type, p.has_solutions,
            p.file_key, p.file_hash, p.status, p.download_count, p.upvote_count, p.created_at, p.updated_at,
            c.code as course_code, c.title as course_title, c.code_normalized,
            d.id as department_id, d.name as department_name, d.code as department_code,
            u.display_name as uploader_name
     FROM papers p
     JOIN courses c ON p.course_id = c.id
     JOIN departments d ON c.department_id = d.id
     JOIN users u ON p.uploader_id = u.id
     WHERE p.id = $1`,
    [id]
  );
  return result.rows[0] || null;
}

export async function getPaperByFileHash(fileHash) {
  const result = await pool.query(
    `SELECT id FROM papers WHERE file_hash = $1`,
    [fileHash]
  );
  return result.rows[0] || null;
}

export async function getPapers(filters = {}) {
  const {
    departmentId,
    courseId,
    year,
    examType,
    hasSolutions,
    uploaderId,
    status = 'published',
    search,
    page = 1,
    limit = 20,
    sort = 'newest',
  } = filters;

  const conditions = [];
  const values = [];
  let paramIndex = 1;

  // Base condition: only published papers for public access
  conditions.push(`p.status = $${paramIndex++}`);
  values.push(status);

  if (departmentId) {
    conditions.push(`c.department_id = $${paramIndex++}`);
    values.push(departmentId);
  }
  if (courseId) {
    conditions.push(`p.course_id = $${paramIndex++}`);
    values.push(courseId);
  }
  if (year) {
    conditions.push(`p.year = $${paramIndex++}`);
    values.push(year);
  }
  if (examType) {
    conditions.push(`p.exam_type = $${paramIndex++}`);
    values.push(examType);
  }
  if (hasSolutions !== undefined) {
    conditions.push(`p.has_solutions = $${paramIndex++}`);
    values.push(hasSolutions);
  }
  if (uploaderId) {
    conditions.push(`p.uploader_id = $${paramIndex++}`);
    values.push(uploaderId);
  }
  if (search) {
    conditions.push(`(c.code ILIKE $${paramIndex} OR c.title ILIKE $${paramIndex} OR d.name ILIKE $${paramIndex})`);
    values.push(`%${search}%`);
    paramIndex++;
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;

  // Sorting
  let orderBy = 'p.created_at DESC';
  switch (sort) {
    case 'oldest':
      orderBy = 'p.created_at ASC';
      break;
    case 'most_downloaded':
      orderBy = 'p.download_count DESC, p.created_at DESC';
      break;
    case 'most_upvoted':
      orderBy = 'p.upvote_count DESC, p.created_at DESC';
      break;
    default:
      orderBy = 'p.created_at DESC';
  }

  // Get total count
  const countResult = await pool.query(
    `SELECT COUNT(*) FROM papers p
     JOIN courses c ON p.course_id = c.id
     JOIN departments d ON c.department_id = d.id
     ${whereClause}`,
    values
  );
  const total = parseInt(countResult.rows[0].count, 10);

  // Get paginated results
  values.push(limit, (page - 1) * limit);
  const result = await pool.query(
    `SELECT p.id, p.course_id, p.uploader_id, p.year, p.exam_type, p.has_solutions,
            p.file_key, p.file_hash, p.status, p.download_count, p.upvote_count, p.created_at,
            c.code as course_code, c.title as course_title, c.code_normalized,
            d.name as department_name, d.code as department_code,
            u.display_name as uploader_name
     FROM papers p
     JOIN courses c ON p.course_id = c.id
     JOIN departments d ON c.department_id = d.id
     JOIN users u ON p.uploader_id = u.id
     ${whereClause}
     ORDER BY ${orderBy}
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

export async function incrementDownloadCount(paperId) {
  await pool.query(
    `UPDATE papers SET download_count = download_count + 1 WHERE id = $1`,
    [paperId]
  );
}

export async function deletePaper(paperId, requesterId, requesterRole) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Get paper to check ownership
    const paperResult = await client.query(
      `SELECT uploader_id, file_key FROM papers WHERE id = $1`,
      [paperId]
    );

    if (paperResult.rows.length === 0) {
      throw new Error('NOT_FOUND');
    }

    const paper = paperResult.rows[0];
    const isOwner = paper.uploader_id === requesterId;
    const isModerator = requesterRole === 'moderator' || requesterRole === 'admin';

    if (!isOwner && !isModerator) {
      throw new Error('FORBIDDEN');
    }

    // Delete the paper (cascades to votes, reports)
    await client.query(`DELETE FROM papers WHERE id = $1`, [paperId]);

    await client.query('COMMIT');
    return { fileKey: paper.file_key };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function getPapersByUploader(uploaderId, { page = 1, limit = 20 }) {
  const values = [uploaderId, limit, (page - 1) * limit];
  const result = await pool.query(
    `SELECT p.id, p.course_id, p.uploader_id, p.year, p.exam_type, p.has_solutions,
            p.file_key, p.file_hash, p.status, p.download_count, p.upvote_count, p.created_at,
            c.code as course_code, c.title as course_title, c.code_normalized,
            d.name as department_name, d.code as department_code
     FROM papers p
     JOIN courses c ON p.course_id = c.id
     JOIN departments d ON c.department_id = d.id
     WHERE p.uploader_id = $1
     ORDER BY p.created_at DESC
     LIMIT $2 OFFSET $3`,
    values
  );

  const countResult = await pool.query(
    `SELECT COUNT(*) FROM papers WHERE uploader_id = $1`,
    [uploaderId]
  );
  const total = parseInt(countResult.rows[0].count, 10);

  return {
    data: result.rows,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export async function getFlaggedPapers({ page = 1, limit = 20 }) {
  const values = [limit, (page - 1) * limit];
  const result = await pool.query(
    `SELECT p.id, p.course_id, p.uploader_id, p.year, p.exam_type, p.has_solutions,
            p.file_key, p.file_hash, p.status, p.download_count, p.upvote_count, p.created_at,
            c.code as course_code, c.title as course_title, c.code_normalized,
            d.name as department_name, d.code as department_code,
            u.display_name as uploader_name,
            (SELECT COUNT(*) FROM paper_reports WHERE paper_id = p.id AND resolved = FALSE) as unresolved_reports
     FROM papers p
     JOIN courses c ON p.course_id = c.id
     JOIN departments d ON c.department_id = d.id
     JOIN users u ON p.uploader_id = u.id
     WHERE p.status = 'flagged'
     ORDER BY p.created_at DESC
     LIMIT $1 OFFSET $2`,
    values
  );

  const countResult = await pool.query(
    `SELECT COUNT(*) FROM papers WHERE status = 'flagged'`
  );
  const total = parseInt(countResult.rows[0].count, 10);

  return {
    data: result.rows,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export async function updatePaperStatus(paperId, status) {
  const result = await pool.query(
    `UPDATE papers SET status = $1, updated_at = now() WHERE id = $2
     RETURNING id, status, updated_at`,
    [status, paperId]
  );
  return result.rows[0] || null;
}

export async function getPaperYears() {
  const result = await pool.query(
    `SELECT DISTINCT year FROM papers WHERE status = 'published' ORDER BY year DESC`
  );
  return result.rows.map(r => r.year);
}

export async function getPaperExamTypes() {
  const result = await pool.query(
    `SELECT DISTINCT exam_type FROM papers WHERE status = 'published' ORDER BY exam_type`
  );
  return result.rows.map(r => r.exam_type);
}