import { Router } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { authorize } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import { projectController } from './project.controller.js';
import {
  createProjectSchema,
  updateProjectSchema,
  listProjectsSchema,
  idParam,
  inviteMemberSchema,
  updateMemberRoleSchema,
  memberParam,
} from './project.validation.js';
import { activityController } from '../activity/activity.controller.js';
import { listActivitySchema } from '../activity/activity.validation.js';
import taskRouter from '../tasks/task.routes.js';
import { dashboardController } from '../dashboard/dashboard.controller.js';

const router = Router();

// Every project route requires an authenticated user.
router.use(authenticate);

// Collection
router.get('/', validate(listProjectsSchema), projectController.list);
router.post('/', validate(createProjectSchema), projectController.create);

// Single project (membership + role checked by authorize)
router.get('/:projectId', validate(idParam), authorize('project.view'), projectController.get);
router.patch(
  '/:projectId',
  validate(updateProjectSchema),
  authorize('project.update'),
  projectController.update
);
router.delete(
  '/:projectId',
  validate(idParam),
  authorize('project.delete'),
  projectController.remove
);

// Members
router.get(
  '/:projectId/members',
  validate(idParam),
  authorize('member.view'),
  projectController.listMembers
);
router.post(
  '/:projectId/members',
  validate(inviteMemberSchema),
  authorize('member.invite'),
  projectController.inviteMember
);
router.patch(
  '/:projectId/members/:userId',
  validate(updateMemberRoleSchema),
  authorize('member.update_role'),
  projectController.updateMemberRole
);
router.delete(
  '/:projectId/members/:userId',
  validate(memberParam),
  authorize('member.remove'),
  projectController.removeMember
);

// Activity feed
router.get(
  '/:projectId/activity',
  validate(listActivitySchema),
  authorize('activity.view'),
  activityController.list
);

// Dashboard / stats (cached)
router.get(
  '/:projectId/dashboard',
  validate(idParam),
  authorize('dashboard.view'),
  dashboardController.stats
);

// Tasks (nested; task router reads :projectId via mergeParams)
router.use('/:projectId/tasks', taskRouter);

export default router;
