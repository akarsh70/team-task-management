import { withTransaction } from '../../config/db.js';
import { AppError } from '../../utils/AppError.js';
import { commentRepository } from './comment.repository.js';
import { taskRepository } from '../tasks/task.repository.js';
import { activityRepository } from '../activity/activity.repository.js';

// Ensures the task exists AND belongs to the project in the URL.
async function assertTaskInProject(taskId, projectId, conn) {
  const task = await taskRepository.findByIdInProject(taskId, projectId, conn);
  if (!task) throw AppError.notFound('Task not found');
  return task;
}

export const commentService = {
  async list({ taskId, projectId, limit, offset, page }) {
    await assertTaskInProject(taskId, projectId);
    const { rows, total } = await commentRepository.listByTask({ taskId, limit, offset });
    return { data: rows, pagination: { page, limit, total } };
  },

  async create({ taskId, projectId, userId, body }) {
    return withTransaction(async (conn) => {
      await assertTaskInProject(taskId, projectId, conn);
      const comment = await commentRepository.create({ taskId, userId, body }, conn);
      await activityRepository.record(
        { projectId, actorId: userId, action: 'comment.added', metadata: { taskId, commentId: comment.id } },
        conn
      );
      return comment;
    });
  },
};
