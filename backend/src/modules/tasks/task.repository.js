import { pool } from '../../config/db.js';

// Columns a client is allowed to sort by (whitelist prevents SQL injection via
// the `sort` query param).
const SORTABLE = new Set(['created_at', 'updated_at', 'due_date', 'priority', 'title', 'position']);

export const taskRepository = {
  async maxPositionInColumn(projectId, status, conn = pool) {
    const [[row]] = await conn.query(
      'SELECT COALESCE(MAX(position), -1) AS maxPos FROM tasks WHERE project_id = ? AND status = ?',
      [projectId, status]
    );
    return row.maxPos;
  },

  async create(task, conn = pool) {
    const [res] = await conn.query(
      `INSERT INTO tasks
         (project_id, title, description, status, priority, assignee_id, due_date, position)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        task.projectId,
        task.title,
        task.description ?? null,
        task.status,
        task.priority,
        task.assigneeId ?? null,
        task.dueDate ?? null,
        task.position,
      ]
    );
    return res.insertId;
  },

  async findByIdInProject(taskId, projectId, conn = pool) {
    const [rows] = await conn.query(
      `SELECT t.*, u.name AS assignee_name, u.email AS assignee_email
         FROM tasks t
         LEFT JOIN users u ON u.id = t.assignee_id
        WHERE t.id = ? AND t.project_id = ? LIMIT 1`,
      [taskId, projectId]
    );
    return rows[0] || null;
  },

  // List with filtering, search, sorting and pagination — all in SQL.
  async list({ projectId, filters, sort, order, limit, offset }, conn = pool) {
    const where = ['t.project_id = ?'];
    const params = [projectId];

    if (filters.status) {
      where.push('t.status = ?');
      params.push(filters.status);
    }
    if (filters.assigneeId !== undefined) {
      if (filters.assigneeId === null) {
        where.push('t.assignee_id IS NULL');
      } else {
        where.push('t.assignee_id = ?');
        params.push(filters.assigneeId);
      }
    }
    if (filters.priority) {
      where.push('t.priority = ?');
      params.push(filters.priority);
    }
    if (filters.search) {
      where.push('(t.title LIKE ? OR t.description LIKE ?)');
      params.push(`%${filters.search}%`, `%${filters.search}%`);
    }

    const sortCol = SORTABLE.has(sort) ? sort : 'position';
    const sortDir = order === 'desc' ? 'DESC' : 'ASC';
    const whereSql = where.join(' AND ');

    const [rows] = await conn.query(
      `SELECT t.id, t.project_id, t.title, t.description, t.status, t.priority,
              t.assignee_id, t.due_date, t.position, t.created_at, t.updated_at,
              u.name AS assignee_name
         FROM tasks t
         LEFT JOIN users u ON u.id = t.assignee_id
        WHERE ${whereSql}
        ORDER BY t.${sortCol} ${sortDir}, t.id ASC
        LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const [[{ total }]] = await conn.query(
      `SELECT COUNT(*) AS total FROM tasks t WHERE ${whereSql}`,
      params
    );

    return { rows, total };
  },

  async updateFields(taskId, fields, conn = pool) {
    const columns = [];
    const params = [];
    const map = {
      title: 'title',
      description: 'description',
      priority: 'priority',
      dueDate: 'due_date',
      assigneeId: 'assignee_id',
    };
    for (const [key, col] of Object.entries(map)) {
      if (key in fields) {
        columns.push(`${col} = ?`);
        params.push(fields[key]);
      }
    }
    if (columns.length === 0) return;
    params.push(taskId);
    await conn.query(`UPDATE tasks SET ${columns.join(', ')} WHERE id = ?`, params);
  },

  async remove(taskId, conn = pool) {
    await conn.query('DELETE FROM tasks WHERE id = ?', [taskId]);
  },

  // --- ordering primitives (used inside a transaction by the move operation) ---

  async setStatusAndPosition(taskId, status, position, conn) {
    await conn.query('UPDATE tasks SET status = ?, position = ? WHERE id = ?', [
      status,
      position,
      taskId,
    ]);
  },

  // Close the gap left by a task leaving a column.
  async closeGap(projectId, status, position, conn) {
    await conn.query(
      'UPDATE tasks SET position = position - 1 WHERE project_id = ? AND status = ? AND position > ?',
      [projectId, status, position]
    );
  },

  // Open a slot in a column for an incoming task.
  async openSlot(projectId, status, position, conn) {
    await conn.query(
      'UPDATE tasks SET position = position + 1 WHERE project_id = ? AND status = ? AND position >= ?',
      [projectId, status, position]
    );
  },

  // Same-column move downward: everything between old+1..new shifts up by 1.
  async shiftRangeUp(projectId, status, low, high, conn) {
    await conn.query(
      'UPDATE tasks SET position = position - 1 WHERE project_id = ? AND status = ? AND position > ? AND position <= ?',
      [projectId, status, low, high]
    );
  },

  // Same-column move upward: everything between new..old-1 shifts down by 1.
  async shiftRangeDown(projectId, status, low, high, conn) {
    await conn.query(
      'UPDATE tasks SET position = position + 1 WHERE project_id = ? AND status = ? AND position >= ? AND position < ?',
      [projectId, status, low, high]
    );
  },

  async countInColumn(projectId, status, conn = pool) {
    const [[row]] = await conn.query(
      'SELECT COUNT(*) AS n FROM tasks WHERE project_id = ? AND status = ?',
      [projectId, status]
    );
    return row.n;
  },
};
