const express = require('express');
const router = express.Router();
const { authenticate, requireRole } = require('../middleware/auth');
const {
  createCourse,
  getMyCourses,
  getCourseById,
  updateCourse,
  addModule,
  addLesson,
  addAssessment,
  setLessonPublished,
  deleteCourse,
  getSubmissions,
  gradeSubmission,
  getCohorts,
  createCohort,
  createLiveSession,
  addStudentToCohort,
  getStudents,
  getTeacherAnalytics
} = require('../controllers/teacherController');

// Every route below requires: (1) a valid JWT, (2) role === 'teacher'.
router.use(authenticate, requireRole(['teacher']));

router.post('/courses', createCourse);
router.get('/courses', getMyCourses);
router.get('/courses/:courseId', getCourseById);
router.patch('/courses/:courseId', updateCourse);
router.delete('/courses/:courseId', deleteCourse);

router.post('/courses/:courseId/modules', addModule);
router.post('/courses/:courseId/modules/:moduleId/lessons', addLesson);
router.post('/courses/:courseId/modules/:moduleId/lessons/:lessonId/assessments', addAssessment);
router.patch('/courses/:courseId/modules/:moduleId/lessons/:lessonId/publish', setLessonPublished);

router.get('/submissions', getSubmissions);
router.post('/submissions/:submissionId/grade', gradeSubmission);

router.get('/students', getStudents);
router.get('/cohorts', getCohorts);
router.post('/cohorts', createCohort);
router.post('/cohorts/:cohortId/sessions', createLiveSession);
router.post('/cohorts/:cohortId/students', addStudentToCohort);

router.get('/analytics', getTeacherAnalytics);

module.exports = router;

  