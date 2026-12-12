const StorageService = require('../services/storageService');
const User = require('../models/User');

// POST /api/upload/avatar
exports.uploadAvatar = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No image file provided.' });
    }

    const result = await StorageService.saveFile(req.file, 'avatars');

    // Update the authenticated user's avatarUrl across profile and kid gamification
    if (req.user) {
      const user = await User.findById(req.user._id);
      if (user) {
        user.avatarUrl = result.url;
        if (user.role === 'kid') {
          user.gamification = user.gamification || {};
          user.gamification.avatarUrl = result.url;
        }
        await user.save();
      }
    }

    res.status(201).json({
      message: 'Avatar uploaded successfully.',
      url: result.url,
      filename: result.filename,
      storageType: result.storageType
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to upload avatar.', error: err.message });
  }
};

// POST /api/upload/lesson-media (Teacher / Admin)
exports.uploadLessonMedia = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No media file provided.' });
    }

    const result = await StorageService.saveFile(req.file, 'lessons');

    res.status(201).json({
      message: 'Lesson media uploaded successfully.',
      url: result.url,
      filename: result.filename,
      originalname: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size,
      storageType: result.storageType
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to upload lesson media.', error: err.message });
  }
};

// POST /api/upload/submission (Kid / Student)
exports.uploadSubmission = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No assignment file provided.' });
    }

    const result = await StorageService.saveFile(req.file, 'submissions');

    res.status(201).json({
      message: 'Assignment attachment uploaded successfully.',
      url: result.url,
      filename: result.filename,
      originalname: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size,
      storageType: result.storageType
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to upload assignment attachment.', error: err.message });
  }
};

// POST /api/upload/general (Authenticated user)
exports.uploadGeneral = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file provided.' });
    }

    const result = await StorageService.saveFile(req.file, 'general');

    res.status(201).json({
      message: 'File uploaded successfully.',
      url: result.url,
      filename: result.filename,
      originalname: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size,
      storageType: result.storageType
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to upload file.', error: err.message });
  }
};

// DELETE /api/upload (Teacher / Admin)
exports.deleteUploadedFile = async (req, res) => {
  try {
    const { url } = req.body;
    if (!url) {
      return res.status(400).json({ message: 'File URL is required.' });
    }

    const deleted = await StorageService.deleteFile(url);
    if (!deleted) {
      return res.status(404).json({ message: 'File not found or already deleted.' });
    }

    res.json({ message: 'File deleted successfully.' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete file.', error: err.message });
  }
};
