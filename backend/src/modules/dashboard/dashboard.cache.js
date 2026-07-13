import { redis } from '../../config/redis.js';
import { config } from '../../config/env.js';

// One cache key per project's dashboard.
const key = (projectId) => `dashboard:project:${projectId}`;

// All cache access is best-effort: if Redis is down we fall back to the DB and
// never fail the request.
export async function getCachedDashboard(projectId) {
  try {
    const raw = await redis.get(key(projectId));
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    console.error('[cache] get failed:', err.message);
    return null;
  }
}

export async function setCachedDashboard(projectId, data) {
  try {
    await redis.set(
      key(projectId),
      JSON.stringify(data),
      'EX',
      config.cache.dashboardTtlSeconds
    );
  } catch (err) {
    console.error('[cache] set failed:', err.message);
  }
}

// Called whenever tasks change so the next dashboard read recomputes.
export async function invalidateDashboard(projectId) {
  try {
    await redis.del(key(projectId));
  } catch (err) {
    console.error('[cache] invalidate failed:', err.message);
  }
}
