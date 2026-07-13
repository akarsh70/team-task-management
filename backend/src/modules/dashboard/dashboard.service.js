import { dashboardRepository } from './dashboard.repository.js';
import { getCachedDashboard, setCachedDashboard } from './dashboard.cache.js';

export const dashboardService = {
  // Cache-aside: serve from Redis when warm, otherwise compute and populate.
  async stats(projectId) {
    const cached = await getCachedDashboard(projectId);
    if (cached) return { ...cached, cached: true };

    const stats = await dashboardRepository.stats(projectId);
    const payload = { projectId, ...stats, generatedAt: new Date().toISOString() };
    await setCachedDashboard(projectId, payload);
    return { ...payload, cached: false };
  },
};
