import { api, resetDb, closeDb, registerUser, auth } from './helpers.js';

beforeAll(resetDb);
afterAll(closeDb);

describe('Project creation & membership', () => {
  test('creating a project also creates the owner admin membership (atomic)', async () => {
    const owner = await registerUser();
    const res = await api()
      .post('/api/projects')
      .set(auth(owner.accessToken))
      .send({ name: 'Apollo', description: 'Moon landing' });

    expect(res.status).toBe(201);
    const projectId = res.body.data.id;
    expect(res.body.data.name).toBe('Apollo');

    // Owner appears in members with the admin role.
    const members = await api()
      .get(`/api/projects/${projectId}/members`)
      .set(auth(owner.accessToken));
    expect(members.status).toBe(200);
    const ownerMember = members.body.data.find((m) => m.email === owner.user.email);
    expect(ownerMember.role).toBe('admin');
  });

  test('non-members cannot see a project (404 hides existence)', async () => {
    const owner = await registerUser();
    const stranger = await registerUser();
    const created = await api()
      .post('/api/projects')
      .set(auth(owner.accessToken))
      .send({ name: 'Private' });
    const projectId = created.body.data.id;

    const res = await api().get(`/api/projects/${projectId}`).set(auth(stranger.accessToken));
    expect(res.status).toBe(404);
  });

  test('a member can be a manager on one project and a member on another (per-project roles)', async () => {
    const alice = await registerUser();
    const bob = await registerUser();

    const p1 = (await api().post('/api/projects').set(auth(alice.accessToken)).send({ name: 'P1' })).body.data;
    const p2 = (await api().post('/api/projects').set(auth(bob.accessToken)).send({ name: 'P2' })).body.data;

    // Alice makes Bob a manager on P1.
    await api()
      .post(`/api/projects/${p1.id}/members`)
      .set(auth(alice.accessToken))
      .send({ email: bob.user.email, role: 'manager' });

    // Bob makes Alice a member on P2.
    await api()
      .post(`/api/projects/${p2.id}/members`)
      .set(auth(bob.accessToken))
      .send({ email: alice.user.email, role: 'member' });

    const bobOnP1 = await api().get(`/api/projects/${p1.id}`).set(auth(bob.accessToken));
    const aliceOnP2 = await api().get(`/api/projects/${p2.id}`).set(auth(alice.accessToken));
    expect(bobOnP1.body.data.role).toBe('manager');
    expect(aliceOnP2.body.data.role).toBe('member');
  });
});
