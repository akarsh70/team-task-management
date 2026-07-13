import { can } from '../modules/rbac/permissions.js';
import { membershipRepository } from '../modules/rbac/membership.repository.js';
import { AppError } from '../utils/AppError.js';

/**
 * Server-side authorization for a per-project action.
 *
 * Resolves the project the request targets, loads the caller's role in that
 * project, and checks it against the permission matrix. Attaches
 * `req.projectId` and `req.role` for downstream handlers.
 *
 * @param {string} action        key in the permission matrix (e.g. 'task.create')
 * @param {(req)=>number|Promise<number>} [resolveProjectId] defaults to req.params.projectId
 */
export function authorize(action, resolveProjectId) {
  return async function authorizeMiddleware(req, res, next) {
    try {
      const projectId = Number(
        resolveProjectId ? await resolveProjectId(req) : req.params.projectId
      );
      if (!projectId || Number.isNaN(projectId)) {
        return next(AppError.badRequest('Missing or invalid project reference'));
      }

      const role = await membershipRepository.getRole(projectId, req.user.id);
      if (!role) {
        // Not a member — hide existence of the project from non-members.
        return next(AppError.notFound('Project not found'));
      }

      if (!can(role, action)) {
        return next(AppError.forbidden(`Your role (${role}) cannot perform: ${action}`));
      }

      req.projectId = projectId;
      req.role = role;
      next();
    } catch (err) {
      next(err);
    }
  };
}
