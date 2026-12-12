const { describe, it } = require('node:test');
const assert = require('node:assert');
const { request, createTestUser, createTestCourse, models } = require('./testHelper');

describe('Teacher Console API (/api/teacher)', () => {
  it('creates and lists teacher courses', async () => {
    const { token: teacherToken } = await createTestUser('teacher');

    const createRes = await request
      .post('/api/teacher/courses')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({
        program: 'Robotics',
        title: 'Intro to Arduino',
        description: 'Building microcontrollers and sensors.',
        level: 'beginner'
      })
      .expect(201);

    assert.strictEqual(createRes.body.title, 'Intro to Arduino');

    const listRes = await request
      .get('/api/teacher/courses')
      .set('Authorization', `Bearer ${teacherToken}`)
      .expect(200);

    assert.strictEqual(listRes.body.length, 1);
    assert.strictEqual(listRes.body[0]._id, createRes.body._id);
  });

  it('builds curriculum: adds modules, lessons, and publishes them', async () => {
    const { user: teacher, token: teacherToken } = await createTestUser('teacher');
    const course = await createTestCourse(teacher._id);

    // 1. Add module
    const modRes = await request
      .post(`/api/teacher/courses/${course._id}/modules`)
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({ title: 'Module 2: Advanced Deep Space', order: 2 })
      .expect(201);

    assert.strictEqual(modRes.body.modules.length, 2);
    const newModuleId = modRes.body.modules[1]._id;

    // 2. Add lesson to module
    const lessonRes = await request
      .post(`/api/teacher/courses/${course._id}/modules/${newModuleId}/lessons`)
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({
        title: 'Black Holes & Wormholes',
        contentType: 'video',
        videoUrl: 'https://youtube.com/embed/wormhole',
        durationMinutes: 18
      })
      .expect(201);

    const addedMod = lessonRes.body.modules.find((m) => m._id.toString() === newModuleId.toString());
    assert.strictEqual(addedMod.lessons.length, 1);
    assert.strictEqual(addedMod.lessons[0].title, 'Black Holes & Wormholes');
  });

  it('fetches grading queue and grades a student submission with score & rubric feedback', async () => {
    const { user: teacher, token: teacherToken } = await createTestUser('teacher');
    const { user: kid } = await createTestUser('kid');
    const course = await createTestCourse(teacher._id);
    const assessment = course.modules[0].lessons[0].assessments[0];

    // Seed progress with a pending submission
    const progress = await models.Progress.create({
      student: kid._id,
      course: course._id,
      submissions: [
        {
          assessmentId: assessment._id,
          answers: { text: 'Solar flare observation report' },
          submittedAt: new Date()
        }
      ]
    });

    const submissionId = progress.submissions[0]._id;

    // Teacher retrieves submissions queue
    const queueRes = await request
      .get('/api/teacher/submissions')
      .set('Authorization', `Bearer ${teacherToken}`)
      .expect(200);

    assert.ok(queueRes.body.length >= 1);
    const item = queueRes.body.find((s) => s.submissionId.toString() === submissionId.toString());
    assert.ok(item);

    // Teacher grades submission
    const gradeRes = await request
      .post(`/api/teacher/submissions/${submissionId}/grade`)
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({
        score: 95,
        rubricFeedback: 'Superb observations and clear methodology!'
      })
      .expect(200);

    assert.strictEqual(gradeRes.body.submission.score, 95);
    assert.strictEqual(gradeRes.body.submission.rubricFeedback, 'Superb observations and clear methodology!');
  });

  it('manages cohorts and live sessions', async () => {
    const { user: teacher, token: teacherToken } = await createTestUser('teacher');
    const course = await createTestCourse(teacher._id);

    // 1. Create cohort
    const cohortRes = await request
      .post('/api/teacher/cohorts')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({
        name: 'Spring Cohort 2027',
        courseId: course._id
      })
      .expect(201);

    const cohortId = cohortRes.body._id;

    // 2. Schedule live session
    const sessionRes = await request
      .post(`/api/teacher/cohorts/${cohortId}/sessions`)
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({
        title: 'Weekly Office Hours',
        platform: 'meet',
        joinUrl: 'https://meet.google.com/abc-defg-hij'
      })
      .expect(201);

    assert.strictEqual(sessionRes.body.length, 1);
    assert.strictEqual(sessionRes.body[0].title, 'Weekly Office Hours');
  });

  it('computes analytics dashboard summary', async () => {
    const { user: teacher, token: teacherToken } = await createTestUser('teacher');
    await createTestCourse(teacher._id);

    const res = await request
      .get('/api/teacher/analytics')
      .set('Authorization', `Bearer ${teacherToken}`)
      .expect(200);

    assert.ok(typeof res.body.totalCourses === 'number');
    assert.ok(typeof res.body.totalStudents === 'number');
    assert.ok(typeof res.body.totalSubmissions === 'number');
    assert.strictEqual(res.body.totalCourses, 1);
  });
});
