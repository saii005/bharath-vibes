const fs = require('fs');
const path = require('path');
const { S3Client, PutObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3');

// Detect if AWS S3 credentials are configured
const isS3Configured = Boolean(
  process.env.AWS_S3_BUCKET &&
  process.env.AWS_REGION &&
  process.env.AWS_ACCESS_KEY_ID &&
  process.env.AWS_SECRET_ACCESS_KEY
);

let s3Client = null;
if (isS3Configured) {
  s3Client = new S3Client({
    region: process.env.AWS_REGION,
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
    }
  });
}

const UPLOADS_ROOT = path.join(__dirname, '..', 'uploads');

// Ensure base upload directory exists
const ensureDirectory = (dirPath) => {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
};

/**
 * Storage service abstraction supporting both local disk and AWS S3
 */
class StorageService {
  /**
   * Save an uploaded file
   * @param {Object} file - Multer file object
   * @param {string} category - 'avatars', 'lessons', 'submissions', 'general'
   * @returns {Promise<{ url: string, filename: string, key?: string }>}
   */
  static async saveFile(file, category = 'general') {
    const safeCategory = category.replace(/[^a-zA-Z0-9_-]/g, '');
    const ext = path.extname(file.originalname).toLowerCase();
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const filename = `${safeCategory}-${uniqueSuffix}${ext}`;

    if (isS3Configured && s3Client) {
      const s3Key = `${safeCategory}/${filename}`;
      const command = new PutObjectCommand({
        Bucket: process.env.AWS_S3_BUCKET,
        Key: s3Key,
        Body: file.buffer,
        ContentType: file.mimetype
      });
      await s3Client.send(command);

      const publicUrl = process.env.AWS_CLOUDFRONT_URL
        ? `${process.env.AWS_CLOUDFRONT_URL.replace(/\/$/, '')}/${s3Key}`
        : `https://${process.env.AWS_S3_BUCKET}.s3.${process.env.AWS_REGION}.amazonaws.com/${s3Key}`;

      return {
        url: publicUrl,
        filename,
        key: s3Key,
        storageType: 's3'
      };
    }

    // Default: Local disk storage
    const targetDir = path.join(UPLOADS_ROOT, safeCategory);
    ensureDirectory(targetDir);

    const targetPath = path.join(targetDir, filename);

    // If multer used memoryStorage (has buffer) vs diskStorage (has path)
    if (file.buffer) {
      fs.writeFileSync(targetPath, file.buffer);
    } else if (file.path) {
      fs.renameSync(file.path, targetPath);
    }

    const relativeUrl = `/uploads/${safeCategory}/${filename}`;
    return {
      url: relativeUrl,
      filename,
      filePath: targetPath,
      storageType: 'local'
    };
  }

  /**
   * Delete a file from storage
   * @param {string} fileUrlOrKey - Relative local URL or S3 key
   */
  static async deleteFile(fileUrlOrKey) {
    if (!fileUrlOrKey) return false;

    try {
      if (isS3Configured && s3Client && !fileUrlOrKey.startsWith('/uploads/')) {
        const key = fileUrlOrKey.replace(/^https?:\/\/[^/]+\//, '');
        await s3Client.send(new DeleteObjectCommand({
          Bucket: process.env.AWS_S3_BUCKET,
          Key: key
        }));
        return true;
      }

      // Local deletion
      if (fileUrlOrKey.startsWith('/uploads/')) {
        const localRelative = fileUrlOrKey.replace(/^\/uploads\//, '');
        const fullPath = path.join(UPLOADS_ROOT, localRelative);
        if (fs.existsSync(fullPath)) {
          fs.unlinkSync(fullPath);
          return true;
        }
      }
    } catch (err) {
      console.error('StorageService deleteFile error:', err.message);
    }
    return false;
  }
}

module.exports = StorageService;
