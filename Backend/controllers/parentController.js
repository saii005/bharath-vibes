const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Progress = require('../models/Progress');
const Course = require('../models/Course');
const Cohort = require('../models/Cohort');
const { generateGradebookReportPdf } = require('../services/pdfService');

// GET /api/parents/children
exports.listChildren = async (req, res) => {
  try {
    const parent = await User.findById(req.user._id).populate(
      'children',
      'name email gamification parentalControls'
    );
    res.json(parent?.children || []);
  } catch (err) {
    res.status(500).json({ message: 'Failed to load children.', error: err.message });
  }
};

// POST /api/parents/children  (Create new child account under this parent)
exports.createChild = async (req, res) => {
  try {
    const { name, email, password, avatarUrl, dailyTimeLimitMinutes = 60, lockAfterHour = '20:00' } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required for the student account.' });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const child = await User.create({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      role: 'kid',
      parentId: req.user._id,
      gamification: {
        stars: 0,
        xp: 0,
        avatarUrl: avatarUrl || '/avatars/default.png',
        badges: ['first_step']
      },
      parentalControls: {
        dailyTimeLimitMinutes: Number(dailyTimeLimitMinutes) || 60,
        lockAfterHour: lockAfterHour || '20:00'
      }
    });

    // Link into parent's children array
    await User.findByIdAndUpdate(req.user._id, { $addToSet: { children: child._id } });

    res.status(201).json({
      message: 'Child account created successfully.',
      child: {
        _id: child._id,
        name: child.name,
        email: child.email,
        gamification: child.gamification,
        parentalControls: child.parentalControls
      }
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to create child account.', error: err.message });
  }
};

// GET /api/parents/available-courses
exports.getAvailableCourses = async (req, res) => {
  try {
    const courses = await Course.find({}).populate('teacher', 'name email');
    res.json(courses);
  } catch (err) {
    res.status(500).json({ message: 'Failed to load available courses.', error: err.message });
  }
};

// POST /api/parents/children/:studentId/enroll
exports.enrollChildInCourse = async (req, res) => {
  try {
    const { studentId } = req.params;
    const { courseId } = req.body;

    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ message: 'Course not found.' });

    let progress = await Progress.findOne({ student: studentId, course: courseId });
    if (!progress) {
      progress = await Progress.create({
        student: studentId,
        course: courseId,
        screenTimeDate: new Date().toISOString().slice(0, 10),
        lessonProgress: [],
        submissions: []
      });
    }

    // If course has a cohort, also enroll student into the cohort
    if (course.cohort) {
      await Cohort.findByIdAndUpdate(course.cohort, { $addToSet: { students: studentId } });
    }

    res.status(201).json({ message: 'Child enrolled successfully.', progress });
  } catch (err) {
    res.status(500).json({ message: 'Failed to enroll child.', error: err.message });
  }
};

// GET /api/parents/children/:studentId/progress
exports.getChildProgress = async (req, res) => {
  try {
    const progress = await Progress.find({ student: req.params.studentId }).populate(
      'course',
      'title program level'
    );
    res.json(progress);
  } catch (err) {
    res.status(500).json({ message: 'Failed to load progress.', error: err.message });
  }
};

// GET /api/parents/children/:studentId/gradebook
exports.getChildGradebook = async (req, res) => {
  try {
    const progressDocs = await Progress.find({ student: req.params.studentId }).populate('course');

    const gradebook = [];
    for (const p of progressDocs) {
      const courseTitle = p.course?.title || 'General Course';
      const assessmentMap = {};
      if (p.course && p.course.modules) {
        for (const m of p.course.modules) {
          for (const l of m.lessons) {
            for (const a of l.assessments || []) {
              assessmentMap[a._id.toString()] = {
                title: a.title,
                passScore: a.passScore,
                lessonTitle: l.title
              };
            }
          }
        }
      }

      for (const s of p.submissions || []) {
        const aInfo = assessmentMap[s.assessmentId?.toString()] || {};
        gradebook.push({
          submissionId: s._id,
          course: courseTitle,
          assessmentTitle: aInfo.title || 'Quiz / Assessment',
          lessonTitle: aInfo.lessonTitle || 'Lesson',
          passScore: aInfo.passScore || 60,
          assessmentId: s.assessmentId,
          score: s.score,
          rubricFeedback: s.rubricFeedback,
          submittedAt: s.submittedAt,
          gradedAt: s.gradedAt
        });
      }
    }

    res.json(gradebook);
  } catch (err) {
    res.status(500).json({ message: 'Failed to load gradebook.', error: err.message });
  }
};

// PATCH /api/parents/children/:studentId/controls
exports.updateScreenTimeControls = async (req, res) => {
  try {
    const { dailyTimeLimitMinutes, lockAfterHour } = req.body;
    const updates = {};
    if (dailyTimeLimitMinutes !== undefined) updates['parentalControls.dailyTimeLimitMinutes'] = dailyTimeLimitMinutes;
    if (lockAfterHour !== undefined) updates['parentalControls.lockAfterHour'] = lockAfterHour;

    const child = await User.findOneAndUpdate(
      { _id: req.params.studentId, role: 'kid' },
      { $set: updates },
      { returnDocument: 'after', runValidators: true }
    ).select('name parentalControls');

    if (!child) return res.status(404).json({ message: 'Child not found.' });
    res.json(child);
  } catch (err) {
    res.status(500).json({ message: 'Failed to update controls.', error: err.message });
  }
};

// GET /api/parents/children/:studentId/report-card
exports.downloadReportCard = async (req, res) => {
  try {
    const child = await User.findById(req.params.studentId).select('name');
    if (!child) return res.status(404).json({ message: 'Child not found.' });

    const progressDocs = await Progress.find({ student: req.params.studentId }).populate('course');
    const grades = [];

    for (const p of progressDocs) {
      const courseTitle = p.course?.title || 'General Course';
      const assessmentMap = {};
      if (p.course?.modules) {
        for (const m of p.course.modules) {
          for (const l of m.lessons) {
            for (const a of l.assessments || []) {
              assessmentMap[a._id.toString()] = { title: a.title, passScore: a.passScore };
            }
          }
        }
      }
      for (const s of p.submissions || []) {
        const aInfo = assessmentMap[s.assessmentId?.toString()] || {};
        grades.push({
          course: courseTitle,
          assessmentTitle: aInfo.title || 'Quiz / Assessment',
          passScore: aInfo.passScore || 60,
          score: s.score,
          rubricFeedback: s.rubricFeedback
        });
      }
    }

    const scores = grades.filter((g) => typeof g.score === 'number').map((g) => g.score);
    const avgScore = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
    const passCount = grades.filter((g) => (g.score || 0) >= (g.passScore || 60)).length;

    const pdfBytes = await generateGradebookReportPdf({
      studentName: child.name,
      parentName: req.user.name,
      grades,
      avgScore,
      passCount
    });

    const safeName = child.name.replace(/[^a-zA-Z0-9_-]+/g, '_');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="Report_Card_${safeName}.pdf"`);
    res.send(Buffer.from(pdfBytes));
  } catch (err) {
    res.status(500).json({ message: 'Failed to generate report card.', error: err.message });
  }
};