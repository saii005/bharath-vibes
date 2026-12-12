const express = require('express');
const router = express.Router();
const { authenticate, requireRole } = require('../middleware/auth');
const {
  uploadAvatar,
  uploadLessonMedia,
  uploadSubmission,
  uploadGeneral,
  handleUploadError
} = require('../middleware/upload');
const uploadController = require('../controllers/uploadController');

// All upload routes require valid authentication
router.use(authenticate);

// Avatar upload (available to all authenticated roles)
router.post(
  '/avatar',
  uploadAvatar.single('file'),
  handleUploadError,
  uploadController.uploadAvatar
);

// Lesson media upload (teachers and admins only)
router.post(
  '/lesson-media',
  requireRole(['teacher', 'admin']),
  uploadLessonMedia.single('file'),
  handleUploadError,
  uploadController.uploadLessonMedia
);

// Assignment submission upload (students/kids and parents)
router.post(
  '/submission',
  requireRole(['kid', 'parent']),
  uploadSubmission.single('file'),
  handleUploadError,
  uploadController.uploadSubmission
);

// General upload (authenticated)
router.post(
  '/general',
  uploadGeneral.single('file'),
  handleUploadError,
  uploadController.uploadGeneral
);

// Delete uploaded file (teachers and admins only)
router.delete(
  '/',
  requireRole(['teacher', 'admin']),
  uploadController.deleteUploadedFile
);

module.exports = router;
