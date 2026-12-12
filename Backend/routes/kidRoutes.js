const express = require('express');
const router = express.Router();
const { authenticate, requireRole, requireActiveKidSession } = require('../middleware/auth');
const {
  getCourses,
  getLesson,
  updateLessonProgress,
  submitAssessment,
  getRewards,
  downloadCertificate
} = require('../controllers/kidController');

// Every kid route requires: (1) valid JWT, (2) role === 'kid'.
router.use(authenticate, requireRole(['kid']));

router.get('/courses', getCourses);
router.get('/courses/:courseId/certificate', downloadCertificate);
router.get('/courses/:courseId/lessons/:lessonId', requireActiveKidSession, getLesson);
router.post('/lessons/:lessonId/progress', requireActiveKidSession, updateLessonProgress);
router.post('/courses/:courseId/assessments/:assessmentId/submit', requireActiveKidSession, submitAssessment);

router.get('/rewards', getRewards);

module.exports = router;