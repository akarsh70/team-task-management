import { Router } from 'express';
import { authorize } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import { commentController } from './comment.controller.js';
import { listCommentsSchema, createCommentSchema } from './comment.validation.js';

// mergeParams to read :projectId and :taskId from parent routers.
const router = Router({ mergeParams: true });

router.get('/', validate(listCommentsSchema), authorize('comment.view'), commentController.list);
router.post('/', validate(createCommentSchema), authorize('comment.create'), commentController.create);

export default router;
