// Per-project Role-Based Access Control.
//
// Roles are scoped to a project (a user can be a manager on one project and a
// member on another). This module is the single source of truth for "which
// role may perform which action" and is a pure function so it can be unit-tested
// in isolation.

export const ROLES = Object.freeze(['admin', 'manager', 'member']);

// action -> set of roles allowed to perform it.
export const PERMISSIONS = Object.freeze({
  // Project
  'project.view': ['admin', 'manager', 'member'],
  'project.update': ['admin', 'manager'],
  'project.delete': ['admin'],

  // Membership
  'member.view': ['admin', 'manager', 'member'],
  'member.invite': ['admin', 'manager'],
  'member.update_role': ['admin'],
  'member.remove': ['admin'],

  // Tasks
  'task.view': ['admin', 'manager', 'member'],
  'task.create': ['admin', 'manager', 'member'],
  'task.update': ['admin', 'manager', 'member'],
  'task.move': ['admin', 'manager', 'member'],
  'task.assign': ['admin', 'manager'],
  'task.delete': ['admin', 'manager'],

  // Comments
  'comment.view': ['admin', 'manager', 'member'],
  'comment.create': ['admin', 'manager', 'member'],

  // Activity & dashboard
  'activity.view': ['admin', 'manager', 'member'],
  'dashboard.view': ['admin', 'manager', 'member'],
});

/**
 * Returns true if `role` is permitted to perform `action`.
 * Unknown actions or roles return false (deny by default).
 */
export function can(role, action) {
  const allowed = PERMISSIONS[action];
  if (!allowed) return false;
  return allowed.includes(role);
}
