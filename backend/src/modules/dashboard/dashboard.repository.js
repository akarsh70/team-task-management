import { pool } from '../../config/db.js';

export const dashboardRepository = {
  // All figures computed with SQL aggregation, not in application code.
  async stats(projectId) {
    const [byStatus] = await pool.query(
      `SELECT status, COUNT(*) AS count
         FROM tasks WHERE project_id = ?
        GROUP BY status`,
      [projectId]
    );

    const [byAssignee] = await pool.query(
      `SELECT t.assignee_id, u.name AS assignee_name, COUNT(*) AS count
         FROM tasks t
         LEFT JOIN users u ON u.id = t.assignee_id
        WHERE t.project_id = ?
        GROUP BY t.assignee_id, u.name
        ORDER BY count DESC`,
      [projectId]
    );

    const [[totals]] = await pool.query(
      `SELECT
          COUNT(*) AS total,
          SUM(CASE WHEN due_date IS NOT NULL AND due_date < NOW() AND status <> 'done'
                   THEN 1 ELSE 0 END) AS overdue,
          SUM(CASE WHEN status = 'done' THEN 1 ELSE 0 END) AS done
         FROM tasks WHERE project_id = ?`,
      [projectId]
    );

    return {
      byStatus: byStatus.map((r) => ({ status: r.status, count: Number(r.count) })),
      byAssignee: byAssignee.map((r) => ({
        assigneeId: r.assignee_id,
        assigneeName: r.assignee_name || 'Unassigned',
        count: Number(r.count),
      })),
      totals: {
        total: Number(totals.total),
        overdue: Number(totals.overdue || 0),
        done: Number(totals.done || 0),
      },
    };
  },
};
