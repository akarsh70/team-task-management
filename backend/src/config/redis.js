import IORedis from 'ioredis';
import { config } from './env.js';

// Shared Redis connection for caching (dashboard stats).
// BullMQ creates its own connections (it requires maxRetriesPerRequest: null).
export const redis = new IORedis({
  host: config.redis.host,
  port: config.redis.port,
  password: config.redis.password,
  lazyConnect: false,
});

redis.on('error', (err) => {
  // Cache is best-effort; log and keep serving from the DB.
  console.error('[redis] connection error:', err.message);
});

// Connection options BullMQ needs (queue + worker).
export const bullConnection = {
  host: config.redis.host,
  port: config.redis.port,
  password: config.redis.password,
  maxRetriesPerRequest: null,
};
