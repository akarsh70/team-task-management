// Pure reminder logic, decoupled from BullMQ and (mostly) from the DB so it can
// be unit-tested. The repository is injected.

/**
 * Classify a task's due date relative to `now`.
 * @returns {'overdue'|'due_soon'|null}
 */
export function classifyDueReason(dueDate, now, withinHours) {
  if (!dueDate) return null;
  const due = new Date(dueDate).getTime();
  const nowMs = now.getTime();
  const horizon = nowMs + withinHours * 3600 * 1000;
  if (due < nowMs) return 'overdue';
  if (due <= horizon) return 'due_soon';
  return null;
}

export function buildReminderMessage(title, reason) {
  return reason === 'overdue'
    ? `Task "${title}" is overdue`
    : `Task "${title}" is due within 24 hours`;
}

/**
 * Scan due/overdue tasks and create one notification per assignee — idempotently.
 * Re-running (including after downtime / missed runs) never duplicates: the
 * repository's insert is keyed on (task, user, due-date snapshot).
 *
 * @param {object} deps
 * @param {object} deps.repository  notificationRepository (or a test double)
 * @param {Date}   [deps.now]
 * @param {number} deps.withinHours
 * @returns {Promise<{scanned:number, created:number}>}
 */
export async function runReminderScan({ repository, now = new Date(), withinHours }) {
  const tasks = await repository.findDueTasks(withinHours);
  let created = 0;

  for (const task of tasks) {
    const reason = classifyDueReason(task.due_date, now, withinHours);
    if (!reason) continue;
    const inserted = await repository.insertIfAbsent({
      userId: task.assignee_id,
      taskId: task.task_id,
      reason,
      dueDate: task.due_date,
      message: buildReminderMessage(task.title, reason),
    });
    if (inserted) created += 1;
  }

  return { scanned: tasks.length, created };
}
