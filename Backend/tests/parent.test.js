const { describe, it } = require('node:test');
const assert = require('node:assert');
const { request, createTestUser, createTestCourse } = require('./testHelper');

describe('Parent API (/api/parents)', () => {
  it('creates a child account linked to the parent', async () => {
    const { user: parent, token: parentToken } = await createTestUser('parent');

    const res = await request
      .post('/api/parents/children')
      .set('Authorization', `Bearer ${parentToken}`)
      .send({
        name: 'Tommy Test',
        email: `tommy_${Date.now()}@example.com`,
        password: 'Password123!',
        dailyTimeLimitMinutes: 45,
        lockAfterHour: '20:30'
      })
      .expect(201);

    assert.ok(res.body.child._id);
    assert.strictEqual(res.body.child.name, 'Tommy Test');
    assert.strictEqual(res.body.child.parentalControls.dailyTimeLimitMinutes, 45);

    // Verify parent's listChildren shows the new child
    const listRes = await request
      .get('/api/parents/children')
      .set('Authorization', `Bearer ${parentToken}`)
      .expect(200);

    assert.strictEqual(listRes.body.length, 1);
    assert.strictEqual(listRes.body[0]._id, res.body.child._id);
  });

  it('enrolls child in an available course', async () => {
    const { token: parentToken, user: parent } = await createTestUser('parent');
    const { user: teacher } = await createTestUser('teacher');
    const course = await createTestCourse(teacher._id);

    const childRes = await request
      .post('/api/parents/children')
      .set('Authorization', `Bearer ${parentToken}`)
      .send({
        name: 'Alice',
        email: `alice_${Date.now()}@example.com`,
        password: 'Password123!'
      })
      .expect(201);

    const childId = childRes.body.child._id;

    const enrollRes = await request
      .post(`/api/parents/children/${childId}/enroll`)
      .set('Authorization', `Bearer ${parentToken}`)
      .send({ courseId: course._id })
      .expect(201);

    assert.match(enrollRes.body.message, /enrolled successfully/i);

    // Verify child progress is readable by parent
    const progRes = await request
      .get(`/api/parents/children/${childId}/progress`)
      .set('Authorization', `Bearer ${parentToken}`)
      .expect(200);

    assert.strictEqual(progRes.body.length, 1);
  });

  it('updates parental controls for screen time and curfew', async () => {
    const { token: parentToken } = await createTestUser('parent');
    const childRes = await request
      .post('/api/parents/children')
      .set('Authorization', `Bearer ${parentToken}`)
      .send({
        name: 'Bob',
        email: `bob_${Date.now()}@example.com`,
        password: 'Password123!'
      })
      .expect(201);

    const childId = childRes.body.child._id;

    const updateRes = await request
      .patch(`/api/parents/children/${childId}/controls`)
      .set('Authorization', `Bearer ${parentToken}`)
      .send({
        dailyTimeLimitMinutes: 120,
        lockAfterHour: '21:00'
      })
      .expect(200);

    assert.strictEqual(updateRes.body.parentalControls.dailyTimeLimitMinutes, 120);
    assert.strictEqual(updateRes.body.parentalControls.lockAfterHour, '21:00');
  });

  it('prevents Parent A from accessing or modifying Parent B child with 403 Forbidden', async () => {
    const { token: parentA } = await createTestUser('parent');
    const { token: parentB } = await createTestUser('parent');

    // Parent A creates Child A
    const childRes = await request
      .post('/api/parents/children')
      .set('Authorization', `Bearer ${parentA}`)
      .send({
        name: 'Child of A',
        email: `childa_${Date.now()}@example.com`,
        password: 'Password123!'
      })
      .expect(201);

    const childAId = childRes.body.child._id;

    // Parent B attempts to access Child A
    const accessRes = await request
      .get(`/api/parents/children/${childAId}/progress`)
      .set('Authorization', `Bearer ${parentB}`)
      .expect(403);

    assert.match(accessRes.body.message, /only view your own linked child/i);
  });
});
