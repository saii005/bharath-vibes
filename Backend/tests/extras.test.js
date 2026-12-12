const { describe, it } = require('node:test');
const assert = require('node:assert');
const speakeasy = require('speakeasy');
const { request, createTestUser, createTestCourse } = require('./testHelper');

const parseBinary = (res, callback) => {
  res.setEncoding('binary');
  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });
  res.on('end', () => {
    callback(null, Buffer.from(data, 'binary'));
  });
};

describe('Two-Factor Auth, PDF Certificates & Admin Console APIs', () => {
  it('supports TOTP 2FA setup, login challenge, invalid rejection, and disable', async () => {
    const { user, token, plainPassword } = await createTestUser('teacher');

    // 1. Setup 2FA
    const setupRes = await request
      .post('/api/auth/2fa/setup')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    assert.ok(setupRes.body.qrCodeDataUrl.startsWith('data:image/png;base64,'));
    assert.ok(setupRes.body.manualEntryKey);
    const secret = setupRes.body.manualEntryKey;

    // 2. Verify setup with valid TOTP
    const setupCode = speakeasy.totp({ secret, encoding: 'base32' });
    const verifyRes = await request
      .post('/api/auth/2fa/verify')
      .set('Authorization', `Bearer ${token}`)
      .send({ code: setupCode })
      .expect(200);

    assert.strictEqual(verifyRes.body.twoFactorEnabled, true);

    // 3. Password login now triggers requires2FA + tempToken
    const loginRes = await request
      .post('/api/auth/login')
      .send({ email: user.email, password: plainPassword })
      .expect(200);

    assert.strictEqual(loginRes.body.requires2FA, true);
    assert.ok(loginRes.body.tempToken);

    // 4. Wrong 2FA code rejected with 401
    await request
      .post('/api/auth/2fa/login')
      .send({ tempToken: loginRes.body.tempToken, code: '000000' })
      .expect(401);

    // 5. Valid 2FA code returns full JWT + user
    const validCode = speakeasy.totp({ secret, encoding: 'base32' });
    const completeLogin = await request
      .post('/api/auth/2fa/login')
      .send({ tempToken: loginRes.body.tempToken, code: validCode })
      .expect(200);

    assert.ok(completeLogin.body.token);
    assert.strictEqual(completeLogin.body.user.twoFactorEnabled, true);

    // 6. Disable 2FA using valid TOTP
    const disableCode = speakeasy.totp({ secret, encoding: 'base32' });
    const disableRes = await request
      .post('/api/auth/2fa/disable')
      .set('Authorization', `Bearer ${completeLogin.body.token}`)
      .send({ code: disableCode })
      .expect(200);

    assert.strictEqual(disableRes.body.twoFactorEnabled, false);
  });

  it('generates valid PDF completion certificate for kid and rejects incomplete courses', async () => {
    const { user: teacher } = await createTestUser('teacher');
    const { token: kidToken } = await createTestUser('kid');
    const course = await createTestCourse(teacher._id);
    const lesson = course.modules[0].lessons[0];

    // Before completing any lesson -> 400
    await request
      .get(`/api/kids/courses/${course._id}/certificate`)
      .set('Authorization', `Bearer ${kidToken}`)
      .expect(400);

    // Complete 1 lesson
    await request
      .post(`/api/kids/lessons/${lesson._id}/progress`)
      .set('Authorization', `Bearer ${kidToken}`)
      .send({
        courseId: course._id,
        resumeAtSeconds: 60,
        isComplete: true,
        screenTimeMinutesDelta: 5
      })
      .expect(200);

    // Download certificate PDF
    const pdfRes = await request
      .get(`/api/kids/courses/${course._id}/certificate`)
      .set('Authorization', `Bearer ${kidToken}`)
      .buffer(true)
      .parse(parseBinary)
      .expect(200);

    assert.match(pdfRes.headers['content-type'], /application\/pdf/);
    assert.strictEqual(pdfRes.body.subarray(0, 5).toString('ascii'), '%PDF-');
  });

  it('generates valid PDF academic report card for parent child view', async () => {
    const { token: parentToken } = await createTestUser('parent');
    const childRes = await request
      .post('/api/parents/children')
      .set('Authorization', `Bearer ${parentToken}`)
      .send({
        name: 'Linked Kid',
        email: `linkedkid_${Date.now()}@example.com`,
        password: 'Password123!'
      })
      .expect(201);

    const childId = childRes.body.child?._id || childRes.body._id || childRes.body.id;

    const pdfRes = await request
      .get(`/api/parents/children/${childId}/report-card`)
      .set('Authorization', `Bearer ${parentToken}`)
      .buffer(true)
      .parse(parseBinary)
      .expect(200);

    assert.match(pdfRes.headers['content-type'], /application\/pdf/);
    assert.strictEqual(pdfRes.body.subarray(0, 5).toString('ascii'), '%PDF-');
  });

  it('enforces admin role and allows overview, user moderation, and course publish toggle', async () => {
    const { user: teacher, token: teacherToken } = await createTestUser('teacher');
    const { user: kid } = await createTestUser('kid');
    const { token: adminToken } = await createTestUser('admin');
    const course = await createTestCourse(teacher._id);

    // Non-admin blocked with 403
    await request
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${teacherToken}`)
      .expect(403);

    // Admin overview
    const ovRes = await request
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    assert.ok(ovRes.body.totalUsers >= 3);
    assert.ok(ovRes.body.totalCourses >= 1);

    // List users
    const usersRes = await request
      .get('/api/admin/users?role=kid')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    assert.ok(Array.isArray(usersRes.body));
    assert.ok(usersRes.body.some((u) => String(u._id) === String(kid._id)));

    // Deactivate kid user
    const deactivateRes = await request
      .patch(`/api/admin/users/${kid._id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false })
      .expect(200);

    assert.strictEqual(deactivateRes.body.isActive, false);

    // Unpublish course
    const unpublishRes = await request
      .patch(`/api/admin/courses/${course._id}/publish`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isPublished: false })
      .expect(200);

    assert.strictEqual(unpublishRes.body.isPublished, false);
  });
});
