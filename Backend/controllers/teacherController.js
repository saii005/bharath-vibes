const Course = require('../models/Course');
const Progress = require('../models/Progress');
const Cohort = require('../models/Cohort');
const User = require('../models/User');

// POST /api/teacher/courses
exports.createCourse = async (req, res) => {
  try {
    const { program, title, description, level } = req.body;

    const course = await Course.create({
      program: program || 'General',
      title,
      description,
      level,
      teacher: req.user._id // ownership is set from the authenticated user
    });

    res.status(201).json(course);
  } catch (err) {
    res.status(500).json({ message: 'Failed to create course.', error: err.message });
  }
};

// GET /api/teacher/courses  (only this teacher's own courses)
exports.getMyCourses = async (req, res) => {
  try {
    const courses = await Course.find({ teacher: req.user._id });
    res.json(courses);
  } catch (err) {
    res.status(500).json({ message: 'Failed to load courses.', error: err.message });
  }
};

// GET /api/teacher/courses/:courseId  (full tree, for the curriculum builder)
exports.getCourseById = async (req, res) => {
  try {
    const course = await Course.findOne({ _id: req.params.courseId, teacher: req.user._id });
    if (!course) return res.status(404).json({ message: 'Course not found.' });
    res.json(course);
  } catch (err) {
    res.status(500).json({ message: 'Failed to load course.', error: err.message });
  }
};

// PATCH /api/teacher/courses/:courseId
exports.updateCourse = async (req, res) => {
  try {
    const EDITABLE_FIELDS = ['title', 'description', 'level', 'program', 'isPublished'];
    const updates = {};
    for (const field of EDITABLE_FIELDS) {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    }

    const course = await Course.findOneAndUpdate(
      { _id: req.params.courseId, teacher: req.user._id },
      updates,
      { returnDocument: 'after', runValidators: true }
    );
    if (!course) return res.status(404).json({ message: 'Course not found or not yours to edit.' });
    res.json(course);
  } catch (err) {
    res.status(500).json({ message: 'Failed to update course.', error: err.message });
  }
};

// POST /api/teacher/courses/:courseId/modules  (add a module to the tree)
exports.addModule = async (req, res) => {
  try {
    const { title, order } = req.body;

    const course = await Course.findOneAndUpdate(
      { _id: req.params.courseId, teacher: req.user._id },
      { $push: { modules: { title, order: order || 1, lessons: [] } } },
      { returnDocument: 'after', runValidators: true }
    );
    if (!course) return res.status(404).json({ message: 'Course not found or not yours to edit.' });
    res.status(201).json(course);
  } catch (err) {
    res.status(500).json({ message: 'Failed to add module.', error: err.message });
  }
};

// POST /api/teacher/courses/:courseId/modules/:moduleId/lessons  (add a lesson to a module)
exports.addLesson = async (req, res) => {
  try {
    const { courseId, moduleId } = req.params;
    const { title, order, contentType, videoUrl, textContent, attachmentUrl, durationMinutes } = req.body;

    const course = await Course.findOne({ _id: courseId, teacher: req.user._id });
    if (!course) return res.status(404).json({ message: 'Course not found or not yours to edit.' });

    const targetModule = course.modules.id(moduleId);
    if (!targetModule) return res.status(404).json({ message: 'Module not found.' });

    targetModule.lessons.push({
      title,
      order: order || (targetModule.lessons.length + 1),
      contentType: contentType || 'video',
      videoUrl: videoUrl || '',
      textContent: textContent || '',
      attachmentUrl: attachmentUrl || '',
      durationMinutes: Number(durationMinutes) || 10,
      isPublished: true,
      assessments: []
    });

    await course.save();
    res.status(201).json(course);
  } catch (err) {
    res.status(500).json({ message: 'Failed to add lesson.', error: err.message });
  }
};

// POST /api/teacher/courses/:courseId/modules/:moduleId/lessons/:lessonId/assessments
exports.addAssessment = async (req, res) => {
  try {
    const { courseId, moduleId, lessonId } = req.params;
    const { title, type, questions, passScore, timeLimitMinutes } = req.body;

    const course = await Course.findOne({ _id: courseId, teacher: req.user._id });
    if (!course) return res.status(404).json({ message: 'Course not found.' });

    const targetModule = course.modules.id(moduleId);
    const targetLesson = targetModule?.lessons.id(lessonId);
    if (!targetLesson) return res.status(404).json({ message: 'Lesson not found.' });

    targetLesson.assessments.push({
      title: title || 'Lesson Quiz',
      type: type || 'quiz',
      questions: questions || [],
      passScore: passScore || 60,
      timeLimitMinutes: timeLimitMinutes || 15
    });

    await course.save();
    res.status(201).json(course);
  } catch (err) {
    res.status(500).json({ message: 'Failed to add assessment.', error: err.message });
  }
};

// PATCH /api/teacher/courses/:courseId/modules/:moduleId/lessons/:lessonId/publish
exports.setLessonPublished = async (req, res) => {
  try {
    const { courseId, moduleId, lessonId } = req.params;
    const { isPublished } = req.body;

    const course = await Course.findOne({ _id: courseId, teacher: req.user._id });
    if (!course) return res.status(404).json({ message: 'Course not found or not yours to edit.' });

    const targetModule = course.modules.id(moduleId);
    const lesson = targetModule?.lessons.id(lessonId);
    if (!lesson) return res.status(404).json({ message: 'Lesson not found.' });

    lesson.isPublished = !!isPublished;
    await course.save();
    res.json(course);
  } catch (err) {
    res.status(500).json({ message: 'Failed to update publish state.', error: err.message });
  }
};

// DELETE /api/teacher/courses/:courseId
exports.deleteCourse = async (req, res) => {
  try {
    const course = await Course.findOneAndDelete({ _id: req.params.courseId, teacher: req.user._id });
    if (!course) return res.status(404).json({ message: 'Course not found or not yours to delete.' });
    res.json({ message: 'Course deleted.' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete course.', error: err.message });
  }
};

// GET /api/teacher/submissions  (Grading Queue)
exports.getSubmissions = async (req, res) => {
  try {
    // Find all courses by this teacher
    const myCourses = await Course.find({ teacher: req.user._id });
    const courseIds = myCourses.map((c) => c._id);

    // Map assessment ID to title and course info
    const assessmentMap = {};
    for (const c of myCourses) {
      for (const m of c.modules) {
        for (const l of m.lessons) {
          for (const a of l.assessments) {
            assessmentMap[a._id.toString()] = {
              title: a.title,
              lessonTitle: l.title,
              courseTitle: c.title,
              passScore: a.passScore
            };
          }
        }
      }
    }

    const progressDocs = await Progress.find({ course: { $in: courseIds } }).populate('student', 'name email');

    const submissions = [];
    for (const p of progressDocs) {
      for (const s of p.submissions) {
        const aInfo = assessmentMap[s.assessmentId.toString()] || {};
        submissions.push({
          submissionId: s._id,
          progressId: p._id,
          student: p.student,
          courseTitle: aInfo.courseTitle || 'Course',
          assessmentTitle: aInfo.title || 'Assessment',
          lessonTitle: aInfo.lessonTitle || 'Lesson',
          answers: s.answers,
          attachmentUrl: s.attachmentUrl || '',
          attachmentName: s.attachmentName || '',
          score: s.score,
          rubricFeedback: s.rubricFeedback,
          isGraded: s.score !== undefined && s.score !== null && s.score > 0,
          submittedAt: s.submittedAt,
          gradedAt: s.gradedAt
        });
      }
    }

    // Sort newest first
    submissions.sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));
    res.json(submissions);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch submissions.', error: err.message });
  }
};

// POST /api/teacher/submissions/:submissionId/grade
exports.gradeSubmission = async (req, res) => {
  try {
    const { submissionId } = req.params;
    const { score, rubricFeedback } = req.body;

    const progress = await Progress.findOne({ 'submissions._id': submissionId });
    if (!progress) return res.status(404).json({ message: 'Submission not found.' });

    const submission = progress.submissions.id(submissionId);
    if (!submission) return res.status(404).json({ message: 'Submission not found.' });

    submission.score = Number(score);
    submission.rubricFeedback = rubricFeedback || '';
    submission.gradedBy = req.user._id;
    submission.gradedAt = new Date();

    await progress.save();
    res.json({ message: 'Submission graded successfully.', submission });
  } catch (err) {
    res.status(500).json({ message: 'Failed to grade submission.', error: err.message });
  }
};

// GET /api/teacher/cohorts
exports.getCohorts = async (req, res) => {
  try {
    const cohorts = await Cohort.find({ teacher: req.user._id })
      .populate('course', 'title level')
      .populate('students', 'name email gamification');
    res.json(cohorts);
  } catch (err) {
    res.status(500).json({ message: 'Failed to load cohorts.', error: err.message });
  }
};

// POST /api/teacher/cohorts
exports.createCohort = async (req, res) => {
  try {
    const { name, courseId, startDate, endDate } = req.body;
    const cohort = await Cohort.create({
      name,
      course: courseId,
      teacher: req.user._id,
      startDate: startDate || new Date(),
      endDate
    });
    res.status(201).json(cohort);
  } catch (err) {
    res.status(500).json({ message: 'Failed to create cohort.', error: err.message });
  }
};

// POST /api/teacher/cohorts/:cohortId/sessions
exports.createLiveSession = async (req, res) => {
  try {
    const { cohortId } = req.params;
    const { title, platform, joinUrl, scheduledAt } = req.body;

    const cohort = await Cohort.findOne({ _id: cohortId, teacher: req.user._id });
    if (!cohort) return res.status(404).json({ message: 'Cohort not found.' });

    cohort.liveSessions.push({
      title,
      platform: platform || 'zoom',
      joinUrl: joinUrl || 'https://meet.google.com/new',
      scheduledAt: scheduledAt || new Date()
    });
    await cohort.save();

    res.status(201).json(cohort.liveSessions);
  } catch (err) {
    res.status(500).json({ message: 'Failed to schedule live session.', error: err.message });
  }
};

// POST /api/teacher/cohorts/:cohortId/students
exports.addStudentToCohort = async (req, res) => {
  try {
    const { cohortId } = req.params;
    const { studentId } = req.body;

    const cohort = await Cohort.findOneAndUpdate(
      { _id: cohortId, teacher: req.user._id },
      { $addToSet: { students: studentId } },
      { returnDocument: 'after' }
    ).populate('students', 'name email gamification');

    if (!cohort) return res.status(404).json({ message: 'Cohort not found.' });

    // Also ensure student has Progress initialized for this cohort's course
    if (cohort.course) {
      const exists = await Progress.findOne({ student: studentId, course: cohort.course });
      if (!exists) {
        await Progress.create({
          student: studentId,
          course: cohort.course,
          screenTimeDate: new Date().toISOString().slice(0, 10),
          lessonProgress: [],
          submissions: []
        });
      }
    }

    res.json({ message: 'Student assigned to batch successfully.', cohort });
  } catch (err) {
    res.status(500).json({ message: 'Failed to assign student to batch.', error: err.message });
  }
};

// GET /api/teacher/students  (Directory of all platform students)
exports.getStudents = async (req, res) => {
  try {
    const students = await User.find({ role: 'kid' })
      .populate('parentId', 'name email')
      .select('name email gamification parentalControls createdAt');
    res.json(students);
  } catch (err) {
    res.status(500).json({ message: 'Failed to load students directory.', error: err.message });
  }
};

// GET /api/teacher/analytics
exports.getTeacherAnalytics = async (req, res) => {
  try {
    const courses = await Course.find({ teacher: req.user._id });
    const courseIds = courses.map((c) => c._id);
    const progressList = await Progress.find({ course: { $in: courseIds } });

    const totalStudents = new Set(progressList.map((p) => p.student.toString())).size;
    const totalSubmissions = progressList.reduce((acc, p) => acc + p.submissions.length, 0);

    const scores = [];
    progressList.forEach((p) => {
      p.submissions.forEach((s) => {
        if (typeof s.score === 'number') scores.push(s.score);
      });
    });
    const avgScore = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;

    res.json({
      totalCourses: courses.length,
      totalStudents,
      totalSubmissions,
      avgScore,
      courses: courses.map((c) => ({
        id: c._id,
        title: c.title,
        level: c.level,
        isPublished: c.isPublished,
        modulesCount: c.modules.length
      }))
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to compute analytics.', error: err.message });
  }
};