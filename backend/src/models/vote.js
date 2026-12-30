// Vote model - database operations for paper votes
import { pool } from '../config/db.js';

export async function votePaper(paperId, userId) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Check if already voted
    const existing = await client.query(
      `SELECT 1 FROM paper_votes WHERE paper_id = $1 AND user_id = $2`,
      [paperId, userId]
    );

    if (existing.rows.length > 0) {
      throw new Error('ALREADY_VOTED');
    }

    // Insert vote (trigger will increment upvote_count)
    await client.query(
      `INSERT INTO paper_votes (paper_id, user_id) VALUES ($1, $2)`,
      [paperId, userId]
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

export async function unvotePaper(paperId, userId) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const result = await client.query(
      `DELETE FROM paper_votes WHERE paper_id = $1 AND user_id = $2`,
      [paperId, userId]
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

export async function hasUserVotedPaper(paperId, userId) {
  const result = await pool.query(
    `SELECT 1 FROM paper_votes WHERE paper_id = $1 AND user_id = $2`,
    [paperId, userId]
  );
  return result.rows.length > 0;
}

export async function getUserVotedPapers(userId) {
  const result = await pool.query(
    `SELECT paper_id FROM paper_votes WHERE user_id = $1`,
    [userId]
  );
  return result.rows.map(r => r.paper_id);
}