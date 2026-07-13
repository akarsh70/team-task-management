import request from 'supertest';
import { createApp } from '../../src/app.js';
import { pool } from '../../src/config/db.js';

export const app = createApp();
export const api = () => request(app);

// Truncate every table between tests for isolation.
export async function resetDb() {
  await pool.query('SET FOREIGN_KEY_CHECKS = 0');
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
    await pool.query(`TRUNCATE TABLE ${t}`);
  }
  await pool.query('SET FOREIGN_KEY_CHECKS = 1');
}

export async function closeDb() {
  await pool.end();
}

let counter = 0;
// Register a fresh user and return { user, accessToken, refreshToken }.
export async function registerUser(overrides = {}) {
  counter += 1;
  const payload = {
    name: overrides.name || `User ${counter}`,
    email: overrides.email || `user${counter}_${Date.now()}@example.com`,
    password: overrides.password || 'Password123!',
  };
  const res = await api().post('/api/auth/register').send(payload);
  if (res.status !== 201) {
    throw new Error(`registerUser failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return { ...res.body, password: payload.password };
}

export function auth(token) {
  return { Authorization: `Bearer ${token}` };
}
