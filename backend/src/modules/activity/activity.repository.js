import { pool } from '../../config/db.js';

export const activityRepository = {
  /**
   * Record an activity entry. Accepts a transaction connection so the log write
   * is atomic with the action that produced it.
   */
  async record({ projectId, actorId, action, metadata = null }, conn = pool) {
    await conn.query(
      'INSERT INTO activity_log (project_id, actor_id, action, metadata) VALUES (?, ?, ?, ?)',
      [projectId, actorId, action, metadata ? JSON.stringify(metadata) : null]
    );
  },

  async listByProject({ projectId, limit, offset }, conn = pool) {
    const [rows] = await conn.query(
      `SELECT a.id, a.action, a.metadata, a.created_at,
              a.actor_id, u.name AS actor_name
         FROM activity_log a
         LEFT JOIN users u ON u.id = a.actor_id
        WHERE a.project_id = ?
        ORDER BY a.created_at DESC, a.id DESC
        LIMIT ? OFFSET ?`,
      [projectId, limit, offset]
    );
    const [[{ total }]] = await conn.query(
      'SELECT COUNT(*) AS total FROM activity_log WHERE project_id = ?',
      [projectId]
    );
    return { rows, total };
  },
};
