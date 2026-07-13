import { Queue } from 'bullmq';
import { bullConnection } from '../config/redis.js';
import { config } from '../config/env.js';

export const REMINDER_QUEUE = 'reminders';

export const reminderQueue = new Queue(REMINDER_QUEUE, { connection: bullConnection });

// Registers the repeatable reminder scan. `upsertJobScheduler` is idempotent —
// re-running it (e.g. on every worker restart) updates rather than duplicates
// the schedule.
export async function scheduleReminderJob() {
  await reminderQueue.upsertJobScheduler(
    'due-date-reminder',
    { pattern: config.reminder.cron },
    { name: 'scan', data: {} }
  );
}
