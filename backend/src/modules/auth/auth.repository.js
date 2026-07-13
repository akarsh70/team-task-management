import { pool } from '../../config/db.js';

export const authRepository = {
  async findByEmail(email, conn = pool) {
    const [rows] = await conn.query(
      'SELECT id, name, email, password_hash FROM users WHERE email = ? LIMIT 1',
      [email]
    );
    return rows[0] || null;
  },

  async findById(id, conn = pool) {
    const [rows] = await conn.query(
      'SELECT id, name, email FROM users WHERE id = ? LIMIT 1',
      [id]
    );
    return rows[0] || null;
  },

  async createUser({ name, email, passwordHash }, conn = pool) {
    const [res] = await conn.query(
      'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
      [name, email, passwordHash]
    );
    return { id: res.insertId, name, email };
  },

  // --- refresh tokens ---

  async storeRefreshToken({ userId, tokenHash, expiresAt }, conn = pool) {
    const [res] = await conn.query(
      'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)',
      [userId, tokenHash, expiresAt]
    );
    return res.insertId;
  },

  async findActiveRefreshToken(tokenHash, conn = pool) {
    const [rows] = await conn.query(
      `SELECT id, user_id, expires_at, revoked_at
         FROM refresh_tokens
        WHERE token_hash = ? LIMIT 1`,
      [tokenHash]
    );
    return rows[0] || null;
  },

  async revokeRefreshToken(id, conn = pool) {
    await conn.query(
      'UPDATE refresh_tokens SET revoked_at = NOW() WHERE id = ? AND revoked_at IS NULL',
      [id]
    );
  },

  async revokeAllForUser(userId, conn = pool) {
    await conn.query(
      'UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = ? AND revoked_at IS NULL',
      [userId]
    );
  },
};
