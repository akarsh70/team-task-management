import { pool } from '../../config/db.js';

export const commentRepository = {
  async create({ taskId, userId, body }, conn = pool) {
    const [res] = await conn.query(
      'INSERT INTO task_comments (task_id, user_id, body) VALUES (?, ?, ?)',
      [taskId, userId, body]
    );
    const [rows] = await conn.query(
      `SELECT c.id, c.task_id, c.user_id, c.body, c.created_at, u.name AS user_name
         FROM task_comments c JOIN users u ON u.id = c.user_id
        WHERE c.id = ?`,
      [res.insertId]
    );
    return rows[0];
  },

  async listByTask({ taskId, limit, offset }, conn = pool) {
    const [rows] = await conn.query(
      `SELECT c.id, c.task_id, c.user_id, c.body, c.created_at, u.name AS user_name
         FROM task_comments c JOIN users u ON u.id = c.user_id
        WHERE c.task_id = ?
        ORDER BY c.created_at DESC, c.id DESC
        LIMIT ? OFFSET ?`,
      [taskId, limit, offset]
    );
    const [[{ total }]] = await conn.query(
      'SELECT COUNT(*) AS total FROM task_comments WHERE task_id = ?',
      [taskId]
    );
    return { rows, total };
  },
};
