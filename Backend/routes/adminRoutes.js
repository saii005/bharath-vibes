const express = require('express');
const router = express.Router();
const { authenticate, requireRole } = require('../middleware/auth');
const {
  getOverview,
  listUsers,
  updateUserStatus,
  listCourses,
  toggleCoursePublish
} = require('../controllers/adminController');

router.use(authenticate, requireRole(['admin']));

router.get('/overview', getOverview);
router.get('/users', listUsers);
router.patch('/users/:userId/status', updateUserStatus);
router.get('/courses', listCourses);
router.patch('/courses/:courseId/publish', toggleCoursePublish);

module.exports = router;
