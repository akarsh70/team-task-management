import { pool } from '../../config/db.js';

export const notificationRepository = {
  // Candidate tasks for reminders: assigned, not done, with a due date at or
  // before the "due soon" horizon (this also includes already-overdue tasks).
  async findDueTasks(withinHours, conn = pool) {
    const [rows] = await conn.query(
      `SELECT t.id AS task_id, t.title, t.due_date, t.assignee_id
         FROM tasks t
        WHERE t.assignee_id IS NOT NULL
          AND t.status <> 'done'
          AND t.due_date IS NOT NULL
          AND t.due_date <= (NOW() + INTERVAL ? HOUR)`,
      [withinHours]
    );
    return rows;
  },

  // Idempotent insert: the UNIQUE(task_id, user_id, due_date_snapshot) key means
  // re-running for the same task+due date is a no-op. Returns true if a new row
  // was created.
  async insertIfAbsent({ userId, taskId, reason, dueDate, message }, conn = pool) {
    const [res] = await conn.query(
      `INSERT IGNORE INTO notifications
         (user_id, task_id, reason, due_date_snapshot, message)
       VALUES (?, ?, ?, ?, ?)`,
      [userId, taskId, reason, dueDate, message]
    );
    return res.affectedRows > 0;
  },
};
