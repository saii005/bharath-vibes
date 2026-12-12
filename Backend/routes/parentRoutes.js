const express = require('express');
const router = express.Router();
const { authenticate, requireRole, requireParentOrTeacher } = require('../middleware/auth');
const {
  listChildren,
  createChild,
  getAvailableCourses,
  enrollChildInCourse,
  getChildProgress,
  getChildGradebook,
  updateScreenTimeControls,
  downloadReportCard
} = require('../controllers/parentController');

router.use(authenticate, requireRole(['parent']));

router.get('/children', listChildren);
router.post('/children', createChild);
router.get('/available-courses', getAvailableCourses);
router.post('/children/:studentId/enroll', requireParentOrTeacher, enrollChildInCourse);

router.get('/children/:studentId/progress', requireParentOrTeacher, getChildProgress);
router.get('/children/:studentId/gradebook', requireParentOrTeacher, getChildGradebook);
router.get('/children/:studentId/report-card', requireParentOrTeacher, downloadReportCard);
router.patch('/children/:studentId/controls', requireParentOrTeacher, updateScreenTimeControls);

module.exports = router;