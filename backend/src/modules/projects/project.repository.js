import { pool } from '../../config/db.js';

export const projectRepository = {
  async create({ name, description, ownerId }, conn = pool) {
    const [res] = await conn.query(
      'INSERT INTO projects (name, description, owner_id) VALUES (?, ?, ?)',
      [name, description ?? null, ownerId]
    );
    return res.insertId;
  },

  async findById(id, conn = pool) {
    const [rows] = await conn.query(
      `SELECT p.id, p.name, p.description, p.owner_id, p.created_at,
              u.name AS owner_name
         FROM projects p
         JOIN users u ON u.id = p.owner_id
        WHERE p.id = ? LIMIT 1`,
      [id]
    );
    return rows[0] || null;
  },

  // Projects the user belongs to, including their role and a task count.
  async listForUser({ userId, limit, offset }, conn = pool) {
    const [rows] = await conn.query(
      `SELECT p.id, p.name, p.description, p.owner_id, p.created_at,
              pm.role,
              (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id) AS task_count
         FROM project_members pm
         JOIN projects p ON p.id = pm.project_id
        WHERE pm.user_id = ?
        ORDER BY p.created_at DESC
        LIMIT ? OFFSET ?`,
      [userId, limit, offset]
    );
    const [[{ total }]] = await conn.query(
      'SELECT COUNT(*) AS total FROM project_members WHERE user_id = ?',
      [userId]
    );
    return { rows, total };
  },

  async update(id, { name, description }, conn = pool) {
    await conn.query('UPDATE projects SET name = ?, description = ? WHERE id = ?', [
      name,
      description ?? null,
      id,
    ]);
  },

  async remove(id, conn = pool) {
    await conn.query('DELETE FROM projects WHERE id = ?', [id]);
  },

  // --- membership ---

  async addMember({ projectId, userId, role }, conn = pool) {
    await conn.query(
      'INSERT INTO project_members (project_id, user_id, role) VALUES (?, ?, ?)',
      [projectId, userId, role]
    );
  },

  async listMembers(projectId, conn = pool) {
    const [rows] = await conn.query(
      `SELECT pm.user_id, u.name, u.email, pm.role, pm.created_at
         FROM project_members pm
         JOIN users u ON u.id = pm.user_id
        WHERE pm.project_id = ?
        ORDER BY pm.created_at ASC`,
      [projectId]
    );
    return rows;
  },

  async updateMemberRole({ projectId, userId, role }, conn = pool) {
    const [res] = await conn.query(
      'UPDATE project_members SET role = ? WHERE project_id = ? AND user_id = ?',
      [role, projectId, userId]
    );
    return res.affectedRows > 0;
  },

  async removeMember({ projectId, userId }, conn = pool) {
    const [res] = await conn.query(
      'DELETE FROM project_members WHERE project_id = ? AND user_id = ?',
      [projectId, userId]
    );
    return res.affectedRows > 0;
  },
};
