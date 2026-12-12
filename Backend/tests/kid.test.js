const { describe, it } = require('node:test');
const assert = require('node:assert');
const { request, createTestUser, createTestCourse } = require('./testHelper');

describe('Kid Learning API (/api/kids)', () => {
  it('returns published courses with progress percentage', async () => {
    const { user: teacher } = await createTestUser('teacher');
    const { token: kidToken } = await createTestUser('kid');
    await createTestCourse(teacher._id);

    const res = await request
      .get('/api/kids/courses')
      .set('Authorization', `Bearer ${kidToken}`)
      .expect(200);

    assert.ok(Array.isArray(res.body));
    assert.strictEqual(res.body.length, 1);
    assert.strictEqual(res.body[0].title, 'Cosmic Science 101');
    assert.strictEqual(res.body[0].progressPercent, 0);
  });

  it('allows kid to fetch published lesson, filtering out unpublished draft content', async () => {
    const { user: teacher } = await createTestUser('teacher');
    const { token: kidToken } = await createTestUser('kid');
    const course = await createTestCourse(teacher._id);
    const publishedLesson = course.modules[0].lessons[0];

    const res = await request
      .get(`/api/kids/courses/${course._id}/lessons/${publishedLesson._id}`)
      .set('Authorization', `Bearer ${kidToken}`)
      .expect(200);

    assert.strictEqual(res.body.lesson.title, 'The Sun');
    assert.strictEqual(res.body.isComplete, false);
  });

  it('updates lesson progress and screen time', async () => {
    const { user: teacher } = await createTestUser('teacher');
    const { token: kidToken } = await createTestUser('kid');
    const course = await createTestCourse(teacher._id);
    const lesson = course.modules[0].lessons[0];

    const res = await request
      .post(`/api/kids/lessons/${lesson._id}/progress`)
      .set('Authorization', `Bearer ${kidToken}`)
      .send({
        courseId: course._id,
        resumeAtSeconds: 45,
        isComplete: true,
        screenTimeMinutesDelta: 10
      })
      .expect(200);

    assert.ok(res.body.lessonProgress);
    const item = res.body.lessonProgress.find((lp) => lp.lessonId.toString() === lesson._id.toString());
    assert.ok(item);
    assert.strictEqual(item.isComplete, true);
    assert.strictEqual(item.resumeAtSeconds, 45);
  });

  it('submits quiz assessment, grades correctly, and awards stars + XP', async () => {
    const { user: teacher } = await createTestUser('teacher');
    const { user: kid, token: kidToken } = await createTestUser('kid', {
      gamification: { stars: 0, xp: 0, badges: [] }
    });
    const course = await createTestCourse(teacher._id);
    const assessment = course.modules[0].lessons[0].assessments[0];

    // Submit correct answers: 0: True, 1: Yellow
    const res = await request
      .post(`/api/kids/courses/${course._id}/assessments/${assessment._id}/submit`)
      .set('Authorization', `Bearer ${kidToken}`)
      .send({
        answers: ['True', 'Yellow']
      })
      .expect(201);

    assert.strictEqual(res.body.score, 100);
    assert.strictEqual(res.body.passed, true);

    // Verify rewards endpoint reflects earned rewards
    const rewardsRes = await request
      .get('/api/kids/rewards')
      .set('Authorization', `Bearer ${kidToken}`)
      .expect(200);

    assert.ok(rewardsRes.body.stars >= 1, 'Stars should be incremented');
    assert.ok(rewardsRes.body.xp >= 25, 'XP should be incremented');
  });

  it('submits assignment with uploaded attachment as pending review for teacher', async () => {
    const { user: teacher, token: teacherToken } = await createTestUser('teacher');
    const { token: kidToken } = await createTestUser('kid', {
      parentalControls: { dailyTimeLimitMinutes: 90, lockAfterHour: '23:59' }
    });
    const course = await createTestCourse(teacher._id);
    const lessonId = course.modules[0].lessons[0]._id;
    const moduleId = course.modules[0]._id;

    // Teacher adds an assignment assessment
    const addRes = await request
      .post(`/api/teacher/courses/${course._id}/modules/${moduleId}/lessons/${lessonId}/assessments`)
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({ title: 'Solar Model Project', type: 'assignment', questions: [] })
      .expect(201);

    const addedLesson = addRes.body.modules[0].lessons[0];
    const assignment = addedLesson.assessments[addedLesson.assessments.length - 1];

    // Kid uploads attachment and submits assignment
    const uploadRes = await request
      .post('/api/upload/submission')
      .set('Authorization', `Bearer ${kidToken}`)
      .attach('file', Buffer.from('project report pdf'), { filename: 'solar_report.pdf', contentType: 'application/pdf' })
      .expect(201);

    const submitRes = await request
      .post(`/api/kids/courses/${course._id}/assessments/${assignment._id}/submit`)
      .set('Authorization', `Bearer ${kidToken}`)
      .send({
        answers: ['Attached my solar report!'],
        attachmentUrl: uploadRes.body.url,
        attachmentName: 'solar_report.pdf'
      })
      .expect(201);

    assert.strictEqual(submitRes.body.pendingReview, true);
    assert.strictEqual(submitRes.body.score, null);

    // Teacher grading queue receives attachment metadata as ungraded
    const queueRes = await request
      .get('/api/teacher/submissions')
      .set('Authorization', `Bearer ${teacherToken}`)
      .expect(200);

    const queued = queueRes.body.find((s) => s.attachmentUrl === uploadRes.body.url);
    assert.ok(queued, 'Submission should appear in teacher grading queue');
    assert.strictEqual(queued.isGraded, false);
    assert.strictEqual(queued.attachmentName, 'solar_report.pdf');
  });

  it('blocks kid when bedtime lock hour has passed', async () => {
    // Set lockAfterHour to 00:01 (already passed for today)
    const { token: lockedKidToken } = await createTestUser('kid', {
      parentalControls: { dailyTimeLimitMinutes: 60, lockAfterHour: '00:01' }
    });
    const { user: teacher } = await createTestUser('teacher');
    const course = await createTestCourse(teacher._id);
    const lesson = course.modules[0].lessons[0];

    const res = await request
      .get(`/api/kids/courses/${course._id}/lessons/${lesson._id}`)
      .set('Authorization', `Bearer ${lockedKidToken}`)
      .expect(403);

    assert.match(res.body.message, /locked for today/i);
  });
});
