import { Router } from 'express';
import { authorize } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import { taskController } from './task.controller.js';
import {
  createTaskSchema,
  updateTaskSchema,
  assignTaskSchema,
  moveTaskSchema,
  listTasksSchema,
  taskIdParam,
} from './task.validation.js';
import commentRouter from '../comments/comment.routes.js';

// mergeParams lets this router read :projectId from the parent route.
const router = Router({ mergeParams: true });

router.get('/', validate(listTasksSchema), authorize('task.view'), taskController.list);
router.post('/', validate(createTaskSchema), authorize('task.create'), taskController.create);

router.get('/:taskId', validate(taskIdParam), authorize('task.view'), taskController.get);
router.patch('/:taskId', validate(updateTaskSchema), authorize('task.update'), taskController.update);
router.patch('/:taskId/move', validate(moveTaskSchema), authorize('task.move'), taskController.move);
router.patch('/:taskId/assign', validate(assignTaskSchema), authorize('task.assign'), taskController.assign);
router.delete('/:taskId', validate(taskIdParam), authorize('task.delete'), taskController.remove);

// Comments on a task
router.use('/:taskId/comments', commentRouter);

export default router;
