const { describe, it } = require('node:test');
const assert = require('node:assert');
const { request, createTestUser } = require('./testHelper');

describe('Media & File Upload API (/api/upload)', () => {
  it('allows authenticated user to upload avatar image', async () => {
    const { token } = await createTestUser('kid');
    const dummyImage = Buffer.from('fake-png-binary-content-12345');

    const res = await request
      .post('/api/upload/avatar')
      .set('Authorization', `Bearer ${token}`)
      .attach('file', dummyImage, 'my-avatar.png')
      .expect(201);

    assert.ok(res.body.url, 'Upload URL must be returned');
    assert.match(res.body.url, /^\/uploads\/avatars\//);
    assert.strictEqual(res.body.storageType, 'local');

    // Verify static serving works for this uploaded file
    const staticRes = await request.get(res.body.url).expect(200);
    assert.ok(staticRes.body);
  });

  it('rejects prohibited file extensions with 400 Bad Request', async () => {
    const { token } = await createTestUser('teacher');
    const dangerousFile = Buffer.from('malicious payload');

    const res = await request
      .post('/api/upload/general')
      .set('Authorization', `Bearer ${token}`)
      .attach('file', dangerousFile, 'trojan.exe')
      .expect(400);

    assert.match(res.body.message, /not permitted|not supported/i);
  });

  it('allows teacher to upload lesson media (video/doc)', async () => {
    const { token } = await createTestUser('teacher');
    const videoBuffer = Buffer.from('sample-mp4-video-data');

    const res = await request
      .post('/api/upload/lesson-media')
      .set('Authorization', `Bearer ${token}`)
      .attach('file', videoBuffer, { filename: 'planet_tour.mp4', contentType: 'video/mp4' })
      .expect(201);

    assert.ok(res.body.url);
    assert.match(res.body.url, /^\/uploads\/lessons\//);
    assert.strictEqual(res.body.mimetype, 'video/mp4');
  });

  it('forbids kid from uploading lesson media with 403 Forbidden', async () => {
    const { token } = await createTestUser('kid');
    const dummyBuffer = Buffer.from('dummy data');

    const res = await request
      .post('/api/upload/lesson-media')
      .set('Authorization', `Bearer ${token}`)
      .attach('file', dummyBuffer, { filename: 'lesson.mp4', contentType: 'video/mp4' })
      .expect(403);

    assert.match(res.body.message, /access denied/i);
  });

  it('allows student to upload assignment submission attachment', async () => {
    const { token } = await createTestUser('kid');
    const docBuffer = Buffer.from('student homework essay');

    const res = await request
      .post('/api/upload/submission')
      .set('Authorization', `Bearer ${token}`)
      .attach('file', docBuffer, { filename: 'homework.pdf', contentType: 'application/pdf' })
      .expect(201);

    assert.ok(res.body.url);
    assert.match(res.body.url, /^\/uploads\/submissions\//);
  });

  it('allows teacher to delete an uploaded file', async () => {
    const { token } = await createTestUser('teacher');
    const dummy = Buffer.from('temp file');

    const uploadRes = await request
      .post('/api/upload/general')
      .set('Authorization', `Bearer ${token}`)
      .attach('file', dummy, 'temp.txt')
      .expect(201);

    const deleteRes = await request
      .delete('/api/upload')
      .set('Authorization', `Bearer ${token}`)
      .send({ url: uploadRes.body.url })
      .expect(200);

    assert.match(deleteRes.body.message, /deleted successfully/i);
  });
});
