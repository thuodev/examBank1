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

export async function createPasswordResetToken(userId, tokenHash, expiresAt) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // Invalidate any previous unused reset tokens for this user
    await client.query(
      `UPDATE password_reset_tokens SET used_at = now()
       WHERE user_id = $1 AND used_at IS NULL`,
      [userId]
    );
    await client.query(
      `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
       VALUES ($1, $2, $3)`,
      [userId, tokenHash, expiresAt]
    );
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function consumePasswordResetToken(tokenHash, newPassword) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const tokenResult = await client.query(
      `SELECT id, user_id
       FROM password_reset_tokens
       WHERE token_hash = $1 AND used_at IS NULL AND expires_at > now()
       FOR UPDATE`,
      [tokenHash]
    );

    if (tokenResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return null;
    }

    const { user_id: userId } = tokenResult.rows[0];
    const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);

    await client.query(
      `UPDATE users SET password_hash = $1, updated_at = now() WHERE id = $2`,
      [passwordHash, userId]
    );

    await client.query(
      `UPDATE password_reset_tokens SET used_at = now()
       WHERE user_id = $1 AND used_at IS NULL`,
      [userId]
    );

    await client.query('COMMIT');
    return userId;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}