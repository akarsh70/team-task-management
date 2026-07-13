import mysql from 'mysql2/promise';
import { config } from './env.js';

// A single shared connection pool for the whole app (data-access layer).
export const pool = mysql.createPool({
  host: config.db.host,
  port: config.db.port,
  user: config.db.user,
  password: config.db.password,
  database: config.db.database,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  namedPlaceholders: true,
  // Return DECIMAL/BIGINT as numbers where safe; keep dates as JS Dates.
  timezone: 'Z',
});

/**
 * Run a set of queries inside a single transaction.
 * The callback receives a dedicated connection; commit/rollback is automatic.
 */
export async function withTransaction(work) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await work(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
