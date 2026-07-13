import {
  classifyDueReason,
  buildReminderMessage,
  runReminderScan,
} from '../../src/jobs/reminder.logic.js';

const now = new Date('2026-07-13T12:00:00Z');

describe('classifyDueReason', () => {
  test('past due date => overdue', () => {
    expect(classifyDueReason('2026-07-13T10:00:00Z', now, 24)).toBe('overdue');
  });

  test('due within the horizon => due_soon', () => {
    expect(classifyDueReason('2026-07-14T06:00:00Z', now, 24)).toBe('due_soon');
  });

  test('due beyond the horizon => null', () => {
    expect(classifyDueReason('2026-07-20T06:00:00Z', now, 24)).toBeNull();
  });

  test('no due date => null', () => {
    expect(classifyDueReason(null, now, 24)).toBeNull();
  });
});

describe('buildReminderMessage', () => {
  test('overdue and due_soon produce distinct messages', () => {
    expect(buildReminderMessage('Ship it', 'overdue')).toMatch(/overdue/i);
    expect(buildReminderMessage('Ship it', 'due_soon')).toMatch(/due within/i);
  });
});

describe('runReminderScan', () => {
  const tasks = [
    { task_id: 1, title: 'Overdue task', due_date: '2026-07-13T09:00:00Z', assignee_id: 10 },
    { task_id: 2, title: 'Due soon task', due_date: '2026-07-14T06:00:00Z', assignee_id: 11 },
    { task_id: 3, title: 'Far task', due_date: '2026-08-01T00:00:00Z', assignee_id: 12 },
  ];

  function makeRepo(existing = new Set()) {
    const created = [];
    return {
      created,
      async findDueTasks() {
        // Mirrors the SQL predicate (<= now + horizon): excludes the far task.
        return tasks.filter(
          (t) => new Date(t.due_date).getTime() <= now.getTime() + 24 * 3600 * 1000
        );
      },
      async insertIfAbsent({ userId, taskId, dueDate }) {
        const key = `${taskId}:${userId}:${dueDate}`;
        if (existing.has(key)) return false; // duplicate => idempotent no-op
        existing.add(key);
        created.push(key);
        return true;
      },
    };
  }

  test('creates one notification per due/overdue task', async () => {
    const repo = makeRepo();
    const result = await runReminderScan({ repository: repo, now, withinHours: 24 });
    expect(result.created).toBe(2); // overdue + due_soon, not the far task
    expect(repo.created).toHaveLength(2);
  });

  test('is idempotent: a second run creates nothing new', async () => {
    const shared = new Set();
    const repo1 = makeRepo(shared);
    await runReminderScan({ repository: repo1, now, withinHours: 24 });

    const repo2 = makeRepo(shared); // same "table" state
    const second = await runReminderScan({ repository: repo2, now, withinHours: 24 });
    expect(second.created).toBe(0);
  });
});
