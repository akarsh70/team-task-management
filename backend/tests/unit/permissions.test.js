import { jest } from '@jest/globals';
import { can, PERMISSIONS, ROLES } from '../../src/modules/rbac/permissions.js';

describe('RBAC permission matrix', () => {
  test('admin can perform every defined action', () => {
    for (const action of Object.keys(PERMISSIONS)) {
      expect(can('admin', action)).toBe(true);
    }
  });

  test('members can view and work on tasks/comments but not manage the project', () => {
    expect(can('member', 'task.view')).toBe(true);
    expect(can('member', 'task.create')).toBe(true);
    expect(can('member', 'task.move')).toBe(true);
    expect(can('member', 'comment.create')).toBe(true);

    // Manager-only / admin-only actions are denied to members.
    expect(can('member', 'task.assign')).toBe(false);
    expect(can('member', 'task.delete')).toBe(false);
    expect(can('member', 'member.invite')).toBe(false);
    expect(can('member', 'project.update')).toBe(false);
    expect(can('member', 'project.delete')).toBe(false);
  });

  test('managers can manage tasks and invite, but cannot delete the project or change roles', () => {
    expect(can('manager', 'task.assign')).toBe(true);
    expect(can('manager', 'task.delete')).toBe(true);
    expect(can('manager', 'member.invite')).toBe(true);
    expect(can('manager', 'project.update')).toBe(true);

    expect(can('manager', 'project.delete')).toBe(false);
    expect(can('manager', 'member.update_role')).toBe(false);
    expect(can('manager', 'member.remove')).toBe(false);
  });

  test('only admins can delete a project and manage roles', () => {
    expect(can('admin', 'project.delete')).toBe(true);
    expect(can('manager', 'project.delete')).toBe(false);
    expect(can('member', 'project.delete')).toBe(false);

    expect(can('admin', 'member.update_role')).toBe(true);
    expect(can('manager', 'member.update_role')).toBe(false);
  });

  test('unknown roles and actions are denied by default', () => {
    expect(can('guest', 'task.view')).toBe(false);
    expect(can('admin', 'task.explode')).toBe(false);
    expect(can(undefined, 'task.view')).toBe(false);
  });

  test('there are exactly three roles', () => {
    expect(ROLES).toEqual(['admin', 'manager', 'member']);
  });
});
