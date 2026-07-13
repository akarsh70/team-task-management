import { api, resetDb, closeDb, auth } from './helpers.js';

beforeAll(resetDb);
afterAll(closeDb);

describe('Auth flow', () => {
  const creds = { name: 'Ada Lovelace', email: `ada_${Date.now()}@example.com`, password: 'Password123!' };

  test('register issues access + refresh tokens and a user', async () => {
    const res = await api().post('/api/auth/register').send(creds);
    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ email: creds.email, name: creds.name });
    expect(res.body.user).not.toHaveProperty('password_hash');
    expect(typeof res.body.accessToken).toBe('string');
    expect(typeof res.body.refreshToken).toBe('string');
  });

  test('duplicate email is rejected with 409', async () => {
    const res = await api().post('/api/auth/register').send(creds);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  test('login with correct credentials succeeds', async () => {
    const res = await api().post('/api/auth/login').send({ email: creds.email, password: creds.password });
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeDefined();
  });

  test('login with wrong password fails with 401', async () => {
    const res = await api().post('/api/auth/login').send({ email: creds.email, password: 'wrong' });
    expect(res.status).toBe(401);
  });

  test('access token authorizes /me; missing token is 401', async () => {
    const login = await api().post('/api/auth/login').send({ email: creds.email, password: creds.password });
    const me = await api().get('/api/auth/me').set(auth(login.body.accessToken));
    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe(creds.email);

    const noAuth = await api().get('/api/auth/me');
    expect(noAuth.status).toBe(401);
  });

  test('refresh rotates the token and rejects the old one (reuse detection)', async () => {
    const login = await api().post('/api/auth/login').send({ email: creds.email, password: creds.password });
    const oldRefresh = login.body.refreshToken;

    const refreshed = await api().post('/api/auth/refresh').send({ refreshToken: oldRefresh });
    expect(refreshed.status).toBe(200);
    expect(refreshed.body.refreshToken).not.toBe(oldRefresh);

    // Reusing the rotated (now revoked) token must fail.
    const reuse = await api().post('/api/auth/refresh').send({ refreshToken: oldRefresh });
    expect(reuse.status).toBe(401);
  });
});
