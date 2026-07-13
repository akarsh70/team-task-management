import { asyncHandler } from '../../utils/asyncHandler.js';
import { parsePagination } from '../../utils/pagination.js';
import { commentService } from './comment.service.js';

export const commentController = {
  list: asyncHandler(async (req, res) => {
    const { limit, offset, page } = parsePagination(req.validatedQuery);
    const result = await commentService.list({
      taskId: Number(req.params.taskId),
      projectId: req.projectId,
      limit,
      offset,
      page,
    });
    res.json(result);
  }),

  create: asyncHandler(async (req, res) => {
    const comment = await commentService.create({
      taskId: Number(req.params.taskId),
      projectId: req.projectId,
      userId: req.user.id,
      body: req.body.body,
    });
    res.status(201).json({ data: comment });
  }),
};
