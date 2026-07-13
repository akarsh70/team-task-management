import { api, resetDb, closeDb, registerUser, auth } from './helpers.js';

beforeAll(resetDb);
afterAll(closeDb);

// Set up a project with an owner (admin), a manager, and a member.
async function setupProject() {
  const admin = await registerUser();
  const manager = await registerUser();
  const member = await registerUser();
  const outsider = await registerUser();

  const project = (
    await api().post('/api/projects').set(auth(admin.accessToken)).send({ name: 'Board' })
  ).body.data;

  await api()
    .post(`/api/projects/${project.id}/members`)
    .set(auth(admin.accessToken))
    .send({ email: manager.user.email, role: 'manager' });
  await api()
    .post(`/api/projects/${project.id}/members`)
    .set(auth(admin.accessToken))
    .send({ email: member.user.email, role: 'member' });

  return { admin, manager, member, outsider, project };
}

describe('Task lifecycle with RBAC enforced', () => {
  test('member can create and move a task; move is reflected server-side', async () => {
    const { member, project } = await setupProject();

    const created = await api()
      .post(`/api/projects/${project.id}/tasks`)
      .set(auth(member.accessToken))
      .send({ title: 'Write docs' });
    expect(created.status).toBe(201);
    const task = created.body.data;
    expect(task.status).toBe('todo');

    const moved = await api()
      .patch(`/api/projects/${project.id}/tasks/${task.id}/move`)
      .set(auth(member.accessToken))
      .send({ status: 'in_progress', position: 0 });
    expect(moved.status).toBe(200);
    expect(moved.body.data.status).toBe('in_progress');
    expect(moved.body.data.position).toBe(0);
  });

  test('member CANNOT delete or reassign a task (manager-only)', async () => {
    const { manager, member, project } = await setupProject();
    const task = (
      await api().post(`/api/projects/${project.id}/tasks`).set(auth(member.accessToken)).send({ title: 'T' })
    ).body.data;

    const del = await api()
      .delete(`/api/projects/${project.id}/tasks/${task.id}`)
      .set(auth(member.accessToken));
    expect(del.status).toBe(403);

    const assign = await api()
      .patch(`/api/projects/${project.id}/tasks/${task.id}/assign`)
      .set(auth(member.accessToken))
      .send({ assigneeId: member.user.id });
    expect(assign.status).toBe(403);

    // Manager can delete.
    const managerDel = await api()
      .delete(`/api/projects/${project.id}/tasks/${task.id}`)
      .set(auth(manager.accessToken));
    expect(managerDel.status).toBe(204);
  });

  test('an outsider cannot touch the project board at all (404)', async () => {
    const { outsider, member, project } = await setupProject();
    const task = (
      await api().post(`/api/projects/${project.id}/tasks`).set(auth(member.accessToken)).send({ title: 'T' })
    ).body.data;

    const list = await api().get(`/api/projects/${project.id}/tasks`).set(auth(outsider.accessToken));
    expect(list.status).toBe(404);

    const move = await api()
      .patch(`/api/projects/${project.id}/tasks/${task.id}/move`)
      .set(auth(outsider.accessToken))
      .send({ status: 'done', position: 0 });
    expect(move.status).toBe(404);
  });

  test('reorder within a column keeps positions contiguous', async () => {
    const { admin, project } = await setupProject();
    const mk = (title) =>
      api().post(`/api/projects/${project.id}/tasks`).set(auth(admin.accessToken)).send({ title });
    const a = (await mk('A')).body.data;
    const b = (await mk('B')).body.data;
    const c = (await mk('C')).body.data;
    expect([a.position, b.position, c.position]).toEqual([0, 1, 2]);

    // Move C to the top of the todo column.
    await api()
      .patch(`/api/projects/${project.id}/tasks/${c.id}/move`)
      .set(auth(admin.accessToken))
      .send({ status: 'todo', position: 0 });

    const list = await api()
      .get(`/api/projects/${project.id}/tasks?status=todo&sort=position&order=asc`)
      .set(auth(admin.accessToken));
    const order = list.body.data.map((t) => t.title);
    expect(order).toEqual(['C', 'A', 'B']);
    const positions = list.body.data.map((t) => t.position);
    expect(positions).toEqual([0, 1, 2]);
  });
});
