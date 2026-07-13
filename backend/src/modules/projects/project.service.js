import { withTransaction } from '../../config/db.js';
import { AppError } from '../../utils/AppError.js';
import { projectRepository } from './project.repository.js';
import { authRepository } from '../auth/auth.repository.js';
import { activityRepository } from '../activity/activity.repository.js';
import { invalidateDashboard } from '../dashboard/dashboard.cache.js';

export const projectService = {
  // Creating a project and its owner membership must be atomic.
  async create({ name, description, ownerId }) {
    return withTransaction(async (conn) => {
      const projectId = await projectRepository.create({ name, description, ownerId }, conn);
      await projectRepository.addMember(
        { projectId, userId: ownerId, role: 'admin' },
        conn
      );
      await activityRepository.record(
        { projectId, actorId: ownerId, action: 'project.created', metadata: { name } },
        conn
      );
      return projectRepository.findById(projectId, conn);
    });
  },

  async list({ userId, limit, offset, page }) {
    const { rows, total } = await projectRepository.listForUser({ userId, limit, offset });
    return { data: rows, pagination: { page, limit, total } };
  },

  async getById(projectId) {
    const project = await projectRepository.findById(projectId);
    if (!project) throw AppError.notFound('Project not found');
    return project;
  },

  async update({ projectId, actorId, name, description }) {
    return withTransaction(async (conn) => {
      await projectRepository.update(projectId, { name, description }, conn);
      await activityRepository.record(
        { projectId, actorId, action: 'project.updated', metadata: { name } },
        conn
      );
      return projectRepository.findById(projectId, conn);
    });
  },

  async remove({ projectId }) {
    await projectRepository.remove(projectId);
    await invalidateDashboard(projectId);
  },

  // --- membership ---

  async listMembers(projectId) {
    return projectRepository.listMembers(projectId);
  },

  async inviteMember({ projectId, actorId, email, role }) {
    const user = await authRepository.findByEmail(email);
    if (!user) throw AppError.notFound('No user found with that email');

    return withTransaction(async (conn) => {
      try {
        await projectRepository.addMember(
          { projectId, userId: user.id, role },
          conn
        );
      } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
          throw AppError.conflict('User is already a member of this project');
        }
        throw err;
      }
      await activityRepository.record(
        {
          projectId,
          actorId,
          action: 'member.invited',
          metadata: { userId: user.id, email, role },
        },
        conn
      );
      return { userId: user.id, name: user.name, email: user.email, role };
    });
  },

  async updateMemberRole({ projectId, actorId, userId, role }) {
    return withTransaction(async (conn) => {
      const project = await projectRepository.findById(projectId, conn);
      // The owner must always remain an admin.
      if (project.owner_id === userId && role !== 'admin') {
        throw AppError.badRequest('The project owner must remain an admin');
      }
      const updated = await projectRepository.updateMemberRole(
        { projectId, userId, role },
        conn
      );
      if (!updated) throw AppError.notFound('Member not found in this project');
      await activityRepository.record(
        {
          projectId,
          actorId,
          action: 'member.role_updated',
          metadata: { userId, role },
        },
        conn
      );
      return { userId, role };
    });
  },

  async removeMember({ projectId, actorId, userId }) {
    return withTransaction(async (conn) => {
      const project = await projectRepository.findById(projectId, conn);
      if (project.owner_id === userId) {
        throw AppError.badRequest('The project owner cannot be removed');
      }
      const removed = await projectRepository.removeMember({ projectId, userId }, conn);
      if (!removed) throw AppError.notFound('Member not found in this project');
      await activityRepository.record(
        { projectId, actorId, action: 'member.removed', metadata: { userId } },
        conn
      );
    });
  },
};
