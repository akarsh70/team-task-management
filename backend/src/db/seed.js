import bcrypt from 'bcrypt';
import { pool, withTransaction } from '../config/db.js';

const PASSWORD = 'Password123!';

async function seed() {
  const hash = await bcrypt.hash(PASSWORD, 10);

  await withTransaction(async (conn) => {
    // Clear existing data (respecting FK order via TRUNCATE with checks off).
    await conn.query('SET FOREIGN_KEY_CHECKS = 0');
    for (const t of [
      'notifications',
      'refresh_tokens',
      'activity_log',
      'task_comments',
      'tasks',
      'project_members',
      'projects',
      'users',
    ]) {
      await conn.query(`TRUNCATE TABLE ${t}`);
    }
    await conn.query('SET FOREIGN_KEY_CHECKS = 1');

    // Users
    const users = [
      ['Alice Admin', 'alice@example.com'],
      ['Bob Manager', 'bob@example.com'],
      ['Carol Member', 'carol@example.com'],
      ['Dave Member', 'dave@example.com'],
    ];
    const userIds = {};
    for (const [name, email] of users) {
      const [res] = await conn.query(
        'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
        [name, email, hash]
      );
      userIds[email] = res.insertId;
    }

    // Project owned by Alice
    const [proj] = await conn.query(
      'INSERT INTO projects (name, description, owner_id) VALUES (?, ?, ?)',
      ['Website Redesign', 'Marketing site rebuild', userIds['alice@example.com']]
    );
    const projectId = proj.insertId;

    // Memberships: Alice admin (owner), Bob manager, Carol member.
    // Dave is intentionally NOT a member (used to test access denial).
    const members = [
      [userIds['alice@example.com'], 'admin'],
      [userIds['bob@example.com'], 'manager'],
      [userIds['carol@example.com'], 'member'],
    ];
    for (const [uid, role] of members) {
      await conn.query(
        'INSERT INTO project_members (project_id, user_id, role) VALUES (?, ?, ?)',
        [projectId, uid, role]
      );
    }

    // A second project where Bob is admin and Carol is manager
    // (demonstrates per-project role scoping).
    const [proj2] = await conn.query(
      'INSERT INTO projects (name, description, owner_id) VALUES (?, ?, ?)',
      ['Mobile App', 'iOS + Android MVP', userIds['bob@example.com']]
    );
    const project2Id = proj2.insertId;
    await conn.query(
      'INSERT INTO project_members (project_id, user_id, role) VALUES (?, ?, ?), (?, ?, ?)',
      [project2Id, userIds['bob@example.com'], 'admin', project2Id, userIds['carol@example.com'], 'manager']
    );

    // Tasks on project 1, ordered by position within status columns.
    const now = new Date();
    const inHours = (h) => new Date(now.getTime() + h * 3600 * 1000);
    const tasks = [
      ['Design homepage', 'todo', 'high', userIds['carol@example.com'], inHours(12), 0],
      ['Set up CI', 'todo', 'medium', userIds['bob@example.com'], inHours(72), 1],
      ['Build nav component', 'in_progress', 'medium', userIds['carol@example.com'], inHours(-6), 0],
      ['API contract review', 'review', 'high', userIds['bob@example.com'], null, 0],
      ['Register domain', 'done', 'low', userIds['alice@example.com'], null, 0],
    ];
    const taskIds = [];
    for (const [title, status, priority, assignee, due, position] of tasks) {
      const [res] = await conn.query(
        `INSERT INTO tasks (project_id, title, status, priority, assignee_id, due_date, position)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [projectId, title, status, priority, assignee, due, position]
      );
      taskIds.push(res.insertId);
    }

    // A couple of comments
    await conn.query(
      'INSERT INTO task_comments (task_id, user_id, body) VALUES (?, ?, ?), (?, ?, ?)',
      [
        taskIds[0], userIds['bob@example.com'], 'Can we use the new brand palette?',
        taskIds[0], userIds['carol@example.com'], 'Yes, starting the mockups today.',
      ]
    );

    // Seed activity entries
    await conn.query(
      `INSERT INTO activity_log (project_id, actor_id, action, metadata)
       VALUES (?, ?, 'project.created', ?), (?, ?, 'task.created', ?)`,
      [
        projectId, userIds['alice@example.com'], JSON.stringify({ name: 'Website Redesign' }),
        projectId, userIds['carol@example.com'], JSON.stringify({ taskId: taskIds[0], title: 'Design homepage' }),
      ]
    );
  });

  console.log('Seed complete.');
  console.log(`All users share the password: ${PASSWORD}`);
  await pool.end();
}

seed().catch(async (err) => {
  console.error(err);
  await pool.end();
  process.exit(1);
});
