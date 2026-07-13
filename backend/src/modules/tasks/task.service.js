import { withTransaction, pool } from '../../config/db.js';
import { AppError } from '../../utils/AppError.js';
import { taskRepository } from './task.repository.js';
import { membershipRepository } from '../rbac/membership.repository.js';
import { activityRepository } from '../activity/activity.repository.js';
import { invalidateDashboard } from '../dashboard/dashboard.cache.js';

const clamp = (n, min, max) => Math.min(Math.max(n, min), max);

// An assignee must be a member of the project the task lives in.
async function assertAssigneeIsMember(projectId, assigneeId, conn) {
  if (assigneeId === null || assigneeId === undefined) return;
  const role = await membershipRepository.getRole(projectId, assigneeId, conn);
  if (!role) throw AppError.badRequest('Assignee must be a member of the project');
}

async function loadTaskOr404(taskId, projectId, conn = pool) {
  const task = await taskRepository.findByIdInProject(taskId, projectId, conn);
  if (!task) throw AppError.notFound('Task not found');
  return task;
}

export const taskService = {
  async create({ projectId, actorId, title, description, status, priority, assigneeId, dueDate }) {
    const result = await withTransaction(async (conn) => {
      await assertAssigneeIsMember(projectId, assigneeId, conn);
      const targetStatus = status || 'todo';
      const position = (await taskRepository.maxPositionInColumn(projectId, targetStatus, conn)) + 1;
      const taskId = await taskRepository.create(
        {
          projectId,
          title,
          description,
          status: targetStatus,
          priority: priority || 'medium',
          assigneeId: assigneeId ?? null,
          dueDate: dueDate ?? null,
          position,
        },
        conn
      );
      await activityRepository.record(
        { projectId, actorId, action: 'task.created', metadata: { taskId, title } },
        conn
      );
      return taskRepository.findByIdInProject(taskId, projectId, conn);
    });
    await invalidateDashboard(projectId);
    return result;
  },

  async list({ projectId, filters, sort, order, limit, offset, page }) {
    const { rows, total } = await taskRepository.list({
      projectId,
      filters,
      sort,
      order,
      limit,
      offset,
    });
    return { data: rows, pagination: { page, limit, total } };
  },

  async getById({ taskId, projectId }) {
    return loadTaskOr404(taskId, projectId);
  },

  async update({ taskId, projectId, actorId, fields }) {
    const result = await withTransaction(async (conn) => {
      await loadTaskOr404(taskId, projectId, conn);
      await taskRepository.updateFields(taskId, fields, conn);
      await activityRepository.record(
        {
          projectId,
          actorId,
          action: 'task.updated',
          metadata: { taskId, fields: Object.keys(fields) },
        },
        conn
      );
      return taskRepository.findByIdInProject(taskId, projectId, conn);
    });
    await invalidateDashboard(projectId);
    return result;
  },

  async assign({ taskId, projectId, actorId, assigneeId }) {
    const result = await withTransaction(async (conn) => {
      await loadTaskOr404(taskId, projectId, conn);
      await assertAssigneeIsMember(projectId, assigneeId, conn);
      await taskRepository.updateFields(taskId, { assigneeId }, conn);
      await activityRepository.record(
        { projectId, actorId, action: 'task.assigned', metadata: { taskId, assigneeId } },
        conn
      );
      return taskRepository.findByIdInProject(taskId, projectId, conn);
    });
    await invalidateDashboard(projectId);
    return result;
  },

  // Move/reorder a task: change its status column and/or position atomically,
  // keeping each column's positions contiguous (0..n-1).
  async move({ taskId, projectId, actorId, status, position }) {
    const result = await withTransaction(async (conn) => {
      const task = await loadTaskOr404(taskId, projectId, conn);
      const oldStatus = task.status;
      const oldPos = task.position;
      const newStatus = status || oldStatus;
      let newPos = position;

      if (newStatus === oldStatus) {
        const size = await taskRepository.countInColumn(projectId, oldStatus, conn);
        newPos = clamp(newPos, 0, Math.max(0, size - 1));
        if (newPos !== oldPos) {
          if (newPos > oldPos) {
            await taskRepository.shiftRangeUp(projectId, oldStatus, oldPos, newPos, conn);
          } else {
            await taskRepository.shiftRangeDown(projectId, oldStatus, newPos, oldPos, conn);
          }
          await taskRepository.setStatusAndPosition(taskId, newStatus, newPos, conn);
        }
      } else {
        const targetSize = await taskRepository.countInColumn(projectId, newStatus, conn);
        newPos = clamp(newPos, 0, targetSize);
        await taskRepository.closeGap(projectId, oldStatus, oldPos, conn);
        await taskRepository.openSlot(projectId, newStatus, newPos, conn);
        await taskRepository.setStatusAndPosition(taskId, newStatus, newPos, conn);
      }

      await activityRepository.record(
        {
          projectId,
          actorId,
          action: 'task.moved',
          metadata: { taskId, from: oldStatus, to: newStatus, position: newPos },
        },
        conn
      );
      return taskRepository.findByIdInProject(taskId, projectId, conn);
    });
    await invalidateDashboard(projectId);
    return result;
  },

  async remove({ taskId, projectId, actorId }) {
    await withTransaction(async (conn) => {
      const task = await loadTaskOr404(taskId, projectId, conn);
      await taskRepository.remove(taskId, conn);
      // Keep the column contiguous after removal.
      await taskRepository.closeGap(projectId, task.status, task.position, conn);
      await activityRepository.record(
        { projectId, actorId, action: 'task.deleted', metadata: { taskId } },
        conn
      );
    });
    await invalidateDashboard(projectId);
  },
};
