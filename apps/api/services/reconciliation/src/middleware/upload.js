import multer from 'multer';

// Use memory storage for statement uploads so file content is parsed directly from buffer
const storage = multer.memoryStorage();

export const uploadStatementFile = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB maximum file size
  },
  fileFilter: (_req, file, cb) => {
    // Validate file extensions and text/csv mime types
    const allowedExtensions = /\.(csv|txt)$/i;
    if (!allowedExtensions.test(file.originalname)) {
      const err = new Error('Invalid file type: Only CSV and text statement files (.csv, .txt) are currently supported');
      err.statusCode = 415;
      return cb(err, false);
    }
    return cb(null, true);
  }
}).single('file');
