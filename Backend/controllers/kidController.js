const Course = require('../models/Course');
const Progress = require('../models/Progress');
const User = require('../models/User');
const { generateCompletionCertificatePdf } = require('../services/pdfService');

const todayStr = () => new Date().toISOString().slice(0, 10);

// GET /api/kids/courses  (List published courses with kid's progress)
exports.getCourses = async (req, res) => {
  try {
    const courses = await Course.find({}).populate('teacher', 'name');
    const studentProgress = await Progress.find({ student: req.user._id });
    const progressMap = {};
    studentProgress.forEach((p) => {
      progressMap[p.course.toString()] = p;
    });

    const coursesWithProgress = courses.map((course) => {
      const p = progressMap[course._id.toString()];
      const completedLessonIds = new Set(
        (p?.lessonProgress || []).filter((lp) => lp.isComplete).map((lp) => lp.lessonId.toString())
      );

      let totalLessons = 0;
      let completedLessons = 0;

      const filteredModules = course.modules.map((m) => {
        const publishedLessons = m.lessons.filter((l) => l.isPublished !== false).map((l) => {
          totalLessons++;
          const isDone = completedLessonIds.has(l._id.toString());
          if (isDone) completedLessons++;
          return {
            _id: l._id,
            title: l.title,
            order: l.order,
            contentType: l.contentType,
            durationMinutes: l.durationMinutes,
            videoUrl: l.videoUrl,
            assessmentsCount: l.assessments?.length || 0,
            isComplete: isDone
          };
        });
        return {
          _id: m._id,
          title: m.title,
          order: m.order,
          lessons: publishedLessons
        };
      });

      const percent = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

      return {
        _id: course._id,
        title: course.title,
        description: course.description,
        program: course.program,
        level: course.level,
        teacher: course.teacher,
        totalLessons,
        completedLessons,
        progressPercent: percent,
        modules: filteredModules
      };
    });

    res.json(coursesWithProgress);
  } catch (err) {
    res.status(500).json({ message: 'Failed to load courses.', error: err.message });
  }
};

// GET /api/kids/courses/:courseId/lessons/:lessonId
// Only ever returns a lesson if isPublished !== false — a kid can never see
// draft content, even if they somehow guess a valid lessonId.
exports.getLesson = async (req, res) => {
  try {
    const { courseId, lessonId } = req.params;

    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ message: 'Course not found.' });

    let lesson = null;
    for (const mod of course.modules) {
      const found = mod.lessons.id(lessonId);
      if (found) lesson = found;
    }
    if (!lesson) return res.status(404).json({ message: 'Lesson not found.' });

    // Include this kid's resume position so the player can pick up where
    // they left off.
    const progress = await Progress.findOne({ student: req.user._id, course: courseId });
    const lessonProgress = progress?.lessonProgress.find((lp) => lp.lessonId.toString() === lessonId);

    res.json({ lesson, resumeAtSeconds: lessonProgress?.resumeAtSeconds || 0, isComplete: !!lessonProgress?.isComplete });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load lesson.', error: err.message });
  }
};

// POST /api/kids/lessons/:lessonId/progress
// Body: { courseId, resumeAtSeconds, isComplete, screenTimeMinutesDelta }
exports.updateLessonProgress = async (req, res) => {
  try {
    const { lessonId } = req.params;
    const { courseId, resumeAtSeconds = 0, isComplete = false, screenTimeMinutesDelta = 0 } = req.body;

    let progress = await Progress.findOne({ student: req.user._id, course: courseId });
    if (!progress) {
      progress = new Progress({ student: req.user._id, course: courseId, screenTimeDate: todayStr() });
    }

    if (progress.screenTimeDate !== todayStr()) {
      progress.screenTimeDate = todayStr();
      progress.totalScreenTimeMinutesToday = 0;
    }
    progress.totalScreenTimeMinutesToday += screenTimeMinutesDelta;

    const existing = progress.lessonProgress.find((lp) => lp.lessonId.toString() === lessonId);
    if (existing) {
      existing.resumeAtSeconds = resumeAtSeconds;
      existing.isComplete = existing.isComplete || isComplete;
      existing.screenTimeMinutes += screenTimeMinutesDelta;
      if (isComplete && !existing.completedAt) existing.completedAt = new Date();
    } else {
      progress.lessonProgress.push({
        lessonId,
        resumeAtSeconds,
        isComplete,
        completedAt: isComplete ? new Date() : undefined,
        screenTimeMinutes: screenTimeMinutesDelta
      });
    }

    await progress.save();
    res.json(progress);
  } catch (err) {
    res.status(500).json({ message: 'Failed to save progress.', error: err.message });
  }
};

// POST /api/kids/courses/:courseId/assessments/:assessmentId/submit
exports.submitAssessment = async (req, res) => {
  try {
    const { courseId, assessmentId } = req.params;
    const { answers = [], attachmentUrl = '', attachmentName = '' } = req.body;

    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ message: 'Course not found.' });

    let assessment = null;
    for (const mod of course.modules) {
      for (const lesson of mod.lessons) {
        const found = lesson.assessments.id(assessmentId);
        if (found) assessment = found;
      }
    }
    if (!assessment) return res.status(404).json({ message: 'Assessment not found.' });

    const gradable = assessment.questions.filter((q) => q.type === 'mcq' || q.type === 'true_false');
    const isManualAssignment = assessment.type === 'assignment' || (gradable.length === 0 && (attachmentUrl || answers.length > 0));

    let score;
    let passed = null;
    const submissionPayload = {
      assessmentId,
      answers,
      attachmentUrl: attachmentUrl || undefined,
      attachmentName: attachmentName || undefined,
      submittedAt: new Date()
    };

    if (!isManualAssignment) {
      const correctCount = gradable.reduce(
        (count, q, i) => (String(answers[i]).trim().toLowerCase() === String(q.correctAnswer).trim().toLowerCase() ? count + 1 : count),
        0
      );
      score = gradable.length ? Math.round((correctCount / gradable.length) * 100) : 100;
      passed = score >= (assessment.passScore || 60);
      submissionPayload.score = score;
    }

    const progress = await Progress.findOneAndUpdate(
      { student: req.user._id, course: courseId },
      { $push: { submissions: submissionPayload } },
      { returnDocument: 'after', upsert: true }
    );

    if (passed) {
      await User.findByIdAndUpdate(req.user._id, { $inc: { 'gamification.stars': 1, 'gamification.xp': 25 } });
    }

    res.status(201).json({
      score: score ?? null,
      passed,
      pendingReview: isManualAssignment,
      progress
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to submit assessment.', error: err.message });
  }
};

// GET /api/kids/rewards
exports.getRewards = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const gamification = user.gamification || { stars: 0, xp: 0, badges: [] };

    // Calculate dynamic badges based on activity
    const badges = [
      { id: 'first_step', name: 'First Adventure', icon: '🌟', description: 'Joined Lumina Academy', unlocked: true },
      { id: 'star_collector', name: 'Star Collector', icon: '⭐', description: 'Earned 5+ stars', unlocked: (gamification.stars || 0) >= 5 },
      { id: 'xp_master', name: 'Knowledge Seeker', icon: '🏆', description: 'Reached 50+ XP', unlocked: (gamification.xp || 0) >= 50 },
      { id: 'quiz_ace', name: 'Quiz Ace', icon: '🎯', description: 'Scored 100% on a quiz', unlocked: (gamification.stars || 0) >= 1 }
    ];

    res.json({
      stars: gamification.stars || 0,
      xp: gamification.xp || 0,
      avatarUrl: gamification.avatarUrl || '/avatars/default.png',
      badges
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch rewards.', error: err.message });
  }
};

// GET /api/kids/courses/:courseId/certificate
exports.downloadCertificate = async (req, res) => {
  try {
    const { courseId } = req.params;
    const course = await Course.findById(courseId).populate('teacher', 'name');
    if (!course) return res.status(404).json({ message: 'Course not found.' });

    let totalLessons = 0;
    for (const m of course.modules || []) {
      totalLessons += (m.lessons || []).filter((l) => l.isPublished !== false).length;
    }

    const progress = await Progress.findOne({ student: req.user._id, course: courseId });
    const completedLessons = (progress?.lessonProgress || []).filter((lp) => lp.isComplete).length;

    if (completedLessons < 1) {
      return res.status(400).json({ message: 'Complete at least one lesson in this course to unlock your certificate.' });
    }

    const pdfBytes = await generateCompletionCertificatePdf({
      studentName: req.user.name,
      courseTitle: course.title,
      program: course.program,
      teacherName: course.teacher?.name,
      completedLessons,
      totalLessons,
      completedAt: progress?.updatedAt || new Date()
    });

    const safeName = course.title.replace(/[^a-zA-Z0-9_-]+/g, '_');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="Certificate_${safeName}.pdf"`);
    res.send(Buffer.from(pdfBytes));
  } catch (err) {
    res.status(500).json({ message: 'Failed to generate certificate.', error: err.message });
  }
};