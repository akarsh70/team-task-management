import { asyncHandler } from '../../utils/asyncHandler.js';
import { parsePagination } from '../../utils/pagination.js';
import { projectService } from './project.service.js';

export const projectController = {
  create: asyncHandler(async (req, res) => {
    const project = await projectService.create({
      name: req.body.name,
      description: req.body.description,
      ownerId: req.user.id,
    });
    res.status(201).json({ data: project });
  }),

  list: asyncHandler(async (req, res) => {
    const { limit, offset, page } = parsePagination(req.validatedQuery);
    const result = await projectService.list({ userId: req.user.id, limit, offset, page });
    res.json(result);
  }),

  get: asyncHandler(async (req, res) => {
    const project = await projectService.getById(req.projectId);
    res.json({ data: { ...project, role: req.role } });
  }),

  update: asyncHandler(async (req, res) => {
    const project = await projectService.update({
      projectId: req.projectId,
      actorId: req.user.id,
      name: req.body.name,
      description: req.body.description,
    });
    res.json({ data: project });
  }),

  remove: asyncHandler(async (req, res) => {
    await projectService.remove({ projectId: req.projectId });
    res.status(204).send();
  }),

  // --- members ---

  listMembers: asyncHandler(async (req, res) => {
    const members = await projectService.listMembers(req.projectId);
    res.json({ data: members });
  }),

  inviteMember: asyncHandler(async (req, res) => {
    const member = await projectService.inviteMember({
      projectId: req.projectId,
      actorId: req.user.id,
      email: req.body.email,
      role: req.body.role,
    });
    res.status(201).json({ data: member });
  }),

  updateMemberRole: asyncHandler(async (req, res) => {
    const member = await projectService.updateMemberRole({
      projectId: req.projectId,
      actorId: req.user.id,
      userId: Number(req.params.userId),
      role: req.body.role,
    });
    res.json({ data: member });
  }),

  removeMember: asyncHandler(async (req, res) => {
    await projectService.removeMember({
      projectId: req.projectId,
      actorId: req.user.id,
      userId: Number(req.params.userId),
    });
    res.status(204).send();
  }),
};
