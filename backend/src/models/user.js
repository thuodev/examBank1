// User model - database operations for users
import { pool } from '../config/db.js';
import bcrypt from 'bcrypt';

const SALT_ROUNDS = 10;

export async function createUser({ email, password, displayName, departmentId, role = 'student' }) {
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const result = await pool.query(
    `INSERT INTO users (email, password_hash, display_name, department_id, role)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, email, display_name, department_id, role, created_at`,
    [email, passwordHash, displayName, departmentId, role]
  );
  return result.rows[0];
}

export async function findUserByEmail(email) {
  const result = await pool.query(
    `SELECT id, email, password_hash, display_name, department_id, role, created_at
     FROM users WHERE email = $1`,
    [email]
  );
  return result.rows[0] || null;
}

export async function findUserById(id) {
  const result = await pool.query(
    `SELECT id, email, display_name, department_id, role, created_at
     FROM users WHERE id = $1`,
    [id]
  );
  return result.rows[0] || null;
}

export async function verifyPassword(user, password) {
  return bcrypt.compare(password, user.password_hash);
}

export async function updateUser(id, updates) {
  const fields = [];
  const values = [];
  let paramIndex = 1;

  if (updates.displayName !== undefined) {
    fields.push(`display_name = $${paramIndex++}`);
    values.push(updates.displayName);
  }
  if (updates.departmentId !== undefined) {
    fields.push(`department_id = $${paramIndex++}`);
    values.push(updates.departmentId);
  }
  if (updates.passwordHash !== undefined) {
    fields.push(`password_hash = $${paramIndex++}`);
    values.push(updates.passwordHash);
  }

  if (fields.length === 0) {
    return findUserById(id);
  }

  fields.push(`updated_at = now()`);
  values.push(id);

  const result = await pool.query(
    `UPDATE users SET ${fields.join(', ')} WHERE id = $${paramIndex}
     RETURNING id, email, display_name, department_id, role, created_at, updated_at`,
    values
  );
  return result.rows[0] || null;
}

export async function getUserUploadCount(userId) {
  const result = await pool.query(
    `SELECT COUNT(*) FROM papers WHERE uploader_id = $1 AND status = 'published'`,
    [userId]
  );
  return parseInt(result.rows[0].count, 10);
}

export async function getUserStats(userId) {
  const result = await pool.query(
    `SELECT
       (SELECT COUNT(*) FROM papers WHERE uploader_id = $1 AND status = 'published') AS uploads,
       (SELECT COALESCE(SUM(upvote_count), 0) FROM papers WHERE uploader_id = $1 AND status = 'published') AS total_upvotes,
       (SELECT COALESCE(SUM(download_count), 0) FROM papers WHERE uploader_id = $1 AND status = 'published') AS total_downloads`,
    [userId]
  );
  return result.rows[0];
}