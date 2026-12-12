const multer = require('multer');
const path = require('path');

// Memory storage keeps file buffer in memory so StorageService can route to S3 or local disk
const storage = multer.memoryStorage();

// Allowed MIME types by purpose
const ALLOWED_MIME_TYPES = {
  avatar: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
  lessonMedia: [
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/svg+xml',
    'application/pdf',
    'video/mp4',
    'video/webm',
    'video/ogg',
    'video/quicktime',
    'audio/mpeg',
    'audio/wav',
    'audio/ogg'
  ],
  submission: [
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain',
    'application/zip',
    'application/x-zip-compressed'
  ],
  general: [
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'application/pdf',
    'text/plain'
  ]
};

const createUploader = (category = 'general', maxSizeBytes = 10 * 1024 * 1024) => {
  const allowed = ALLOWED_MIME_TYPES[category] || ALLOWED_MIME_TYPES.general;

  return multer({
    storage,
    limits: {
      fileSize: maxSizeBytes,
      files: 1
    },
    fileFilter: (req, file, cb) => {
      // Prohibit dangerous extensions explicitly
      const ext = path.extname(file.originalname).toLowerCase();
      const dangerousExtensions = ['.exe', '.bat', '.cmd', '.sh', '.php', '.pl', '.cgi', '.py', '.js', '.vbs', '.msi'];
      if (dangerousExtensions.includes(ext)) {
        return cb(new Error(`File extension '${ext}' is not permitted.`));
      }

      if (!allowed.includes(file.mimetype)) {
        return cb(new Error(`File type '${file.mimetype}' is not supported for ${category}. Allowed: ${allowed.join(', ')}`));
      }

      cb(null, true);
    }
  });
};

// Ready-to-use upload middlewares
const uploadAvatar = createUploader('avatar', 5 * 1024 * 1024); // 5 MB
const uploadLessonMedia = createUploader('lessonMedia', 100 * 1024 * 1024); // 100 MB
const uploadSubmission = createUploader('submission', 25 * 1024 * 1024); // 25 MB
const uploadGeneral = createUploader('general', 15 * 1024 * 1024); // 15 MB

// Error handler wrapper for Multer errors
const handleUploadError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ message: 'File is too large. Exceeds the permitted size limit.' });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({ message: 'Too many files uploaded in a single request.' });
    }
    return res.status(400).json({ message: `Upload error: ${err.message}` });
  } else if (err) {
    return res.status(400).json({ message: err.message });
  }
  next();
};

module.exports = {
  uploadAvatar,
  uploadLessonMedia,
  uploadSubmission,
  uploadGeneral,
  handleUploadError
};
