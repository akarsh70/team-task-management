// UI mirror of the server-side permission matrix, used only to hide actions a
// role can't perform. The server remains the source of truth and re-checks
// every request — this is purely for a role-aware UI.
const PERMISSIONS = {
  'project.update': ['admin', 'manager'],
  'project.delete': ['admin'],
  'member.invite': ['admin', 'manager'],
  'member.update_role': ['admin'],
  'member.remove': ['admin'],
  'task.create': ['admin', 'manager', 'member'],
  'task.assign': ['admin', 'manager'],
  'task.delete': ['admin', 'manager'],
};

export function can(role, action) {
  return (PERMISSIONS[action] || []).includes(role);
}
