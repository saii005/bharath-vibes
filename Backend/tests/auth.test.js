const { describe, it } = require('node:test');
const assert = require('node:assert');
const { request, createTestUser } = require('./testHelper');

describe('Auth API (/api/auth)', () => {
  it('registers a new parent user successfully', async () => {
    const res = await request
      .post('/api/auth/register')
      .send({
        name: 'Jane Parent',
        email: `parent_${Date.now()}@example.com`,
        password: 'Password123!',
        role: 'parent'
      })
      .expect(201);

    assert.ok(res.body.token, 'Token should be returned');
    assert.strictEqual(res.body.user.role, 'parent');
    assert.strictEqual(res.body.user.password, undefined, 'Password should never be returned');
  });

  it('rejects duplicate email registration with 409 Conflict', async () => {
    const email = `dup_${Date.now()}@example.com`;
    await request
      .post('/api/auth/register')
      .send({ name: 'User 1', email, password: 'Password123!', role: 'parent' })
      .expect(201);

    const res = await request
      .post('/api/auth/register')
      .send({ name: 'User 2', email, password: 'Password123!', role: 'parent' })
      .expect(409);

    assert.match(res.body.message, /already registered/i);
  });

  it('rejects registration with missing mandatory fields with 400 Bad Request', async () => {
    const res = await request
      .post('/api/auth/register')
      .send({ email: 'incomplete@example.com' })
      .expect(400);

    assert.match(res.body.message, /required/i);
  });

  it('authenticates valid credentials on login and returns JWT', async () => {
    const { user, plainPassword } = await createTestUser('teacher');

    const res = await request
      .post('/api/auth/login')
      .send({
        email: user.email,
        password: plainPassword
      })
      .expect(200);

    assert.ok(res.body.token, 'Token should be present in response');
    assert.strictEqual(res.body.user.email, user.email);
    assert.strictEqual(res.body.user.role, 'teacher');
  });

  it('rejects invalid password with 401 Unauthorized', async () => {
    const { user } = await createTestUser('kid');

    const res = await request
      .post('/api/auth/login')
      .send({
        email: user.email,
        password: 'completely_wrong_password'
      })
      .expect(401);

    assert.match(res.body.message, /invalid credentials/i);
  });
});
