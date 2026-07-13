import { Worker } from 'bullmq';
import { bullConnection } from '../config/redis.js';
import { config } from '../config/env.js';
import { pool } from '../config/db.js';
import { REMINDER_QUEUE, reminderQueue, scheduleReminderJob } from './reminder.queue.js';
import { runReminderScan } from './reminder.logic.js';
import { notificationRepository } from '../modules/notifications/notification.repository.js';

// Processes the repeatable reminder scan. The scan is idempotent and set-based:
// each run re-evaluates every currently due/overdue task, so a missed run (after
// downtime) is automatically recovered on the next run without duplicating
// notifications.
const worker = new Worker(
  REMINDER_QUEUE,
  async () => {
    const result = await runReminderScan({
      repository: notificationRepository,
      withinHours: config.reminder.dueWithinHours,
    });
    console.log(`[reminder] scanned=${result.scanned} created=${result.created}`);
    return result;
  },
  { connection: bullConnection }
);

worker.on('failed', (job, err) => console.error('[reminder] job failed:', err?.message));
worker.on('ready', () => console.log('[worker] connected to Redis'));

await scheduleReminderJob();
console.log(`[worker] reminder worker started; schedule: "${config.reminder.cron}"`);

async function shutdown(signal) {
  console.log(`\n${signal} received, shutting down worker...`);
  await worker.close();
  await reminderQueue.close();
  await pool.end();
  process.exit(0);
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
