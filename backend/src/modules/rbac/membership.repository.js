import { pool } from '../../config/db.js';

// Data access for a caller's membership/role in a project.
export const membershipRepository = {
  async getRole(projectId, userId, conn = pool) {
    const [rows] = await conn.query(
      'SELECT role FROM project_members WHERE project_id = ? AND user_id = ? LIMIT 1',
      [projectId, userId]
    );
    return rows.length ? rows[0].role : null;
  },
};
