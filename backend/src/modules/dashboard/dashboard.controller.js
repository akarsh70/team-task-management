import { asyncHandler } from '../../utils/asyncHandler.js';
import { dashboardService } from './dashboard.service.js';

export const dashboardController = {
  stats: asyncHandler(async (req, res) => {
    const data = await dashboardService.stats(req.projectId);
    res.json({ data });
  }),
};
