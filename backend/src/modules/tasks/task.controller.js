import { asyncHandler } from '../../utils/asyncHandler.js';
import { parsePagination } from '../../utils/pagination.js';
import { taskService } from './task.service.js';

export const taskController = {
  create: asyncHandler(async (req, res) => {
    const task = await taskService.create({
      projectId: req.projectId,
      actorId: req.user.id,
      title: req.body.title,
      description: req.body.description,
      status: req.body.status,
      priority: req.body.priority,
      assigneeId: req.body.assigneeId,
      dueDate: req.body.dueDate,
    });
    res.status(201).json({ data: task });
  }),

  list: asyncHandler(async (req, res) => {
    const q = req.validatedQuery;
    const { limit, offset, page } = parsePagination(q);
    const filters = {
      status: q.status,
      priority: q.priority,
      search: q.search,
      assigneeId: q.assigneeId === 'none' ? null : q.assigneeId,
    };
    const result = await taskService.list({
      projectId: req.projectId,
      filters,
      sort: q.sort || 'position',
      order: q.order || 'asc',
      limit,
      offset,
      page,
    });
    res.json(result);
  }),

  get: asyncHandler(async (req, res) => {
    const task = await taskService.getById({
      taskId: Number(req.params.taskId),
      projectId: req.projectId,
    });
    res.json({ data: task });
  }),

  update: asyncHandler(async (req, res) => {
    const task = await taskService.update({
      taskId: Number(req.params.taskId),
      projectId: req.projectId,
      actorId: req.user.id,
      fields: req.body,
    });
    res.json({ data: task });
  }),

  assign: asyncHandler(async (req, res) => {
    const task = await taskService.assign({
      taskId: Number(req.params.taskId),
      projectId: req.projectId,
      actorId: req.user.id,
      assigneeId: req.body.assigneeId,
    });
    res.json({ data: task });
  }),

  move: asyncHandler(async (req, res) => {
    const task = await taskService.move({
      taskId: Number(req.params.taskId),
      projectId: req.projectId,
      actorId: req.user.id,
      status: req.body.status,
      position: req.body.position,
    });
    res.json({ data: task });
  }),

  remove: asyncHandler(async (req, res) => {
    await taskService.remove({
      taskId: Number(req.params.taskId),
      projectId: req.projectId,
      actorId: req.user.id,
    });
    res.status(204).send();
  }),
};
