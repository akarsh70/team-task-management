import { asyncHandler } from '../../utils/asyncHandler.js';
import { activityRepository } from './activity.repository.js';
import { parsePagination } from '../../utils/pagination.js';

export const activityController = {
  list: asyncHandler(async (req, res) => {
    const { limit, offset, page } = parsePagination(req.validatedQuery);
    const { rows, total } = await activityRepository.listByProject({
      projectId: req.projectId,
      limit,
      offset,
    });
    res.json({ data: rows, pagination: { page, limit, total } });
  }),
};
