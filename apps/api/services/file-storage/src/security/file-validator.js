import path from 'node:path';
import { AppError } from '@vyapaar/shared';

export const ALLOWED_POLICY = {
  pdf: { mimeTypes: ['application/pdf'], maxBytes: 15 * 1024 * 1024 },
  png: { mimeTypes: ['image/png'], maxBytes: 10 * 1024 * 1024 },
  jpeg: { mimeTypes: ['image/jpeg'], maxBytes: 10 * 1024 * 1024 },
  jpg: { mimeTypes: ['image/jpeg'], maxBytes: 10 * 1024 * 1024 },
  csv: { mimeTypes: ['text/csv', 'application/csv', 'text/plain'], maxBytes: 25 * 1024 * 1024 },
  xlsx: {
    mimeTypes: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/zip'],
    maxBytes: 25 * 1024 * 1024
  },
  docx: {
    mimeTypes: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/zip'],
    maxBytes: 20 * 1024 * 1024
  },
  txt: { mimeTypes: ['text/plain'], maxBytes: 5 * 1024 * 1024 }
};

const BLOCKED_EXTENSIONS = new Set([
  'exe', 'bat', 'cmd', 'sh', 'ps1', 'js', 'mjs', 'cjs', 'html', 'htm', 'svg', 'php', 'py', 'rb', 'dll', 'so'
]);

export function sanitizeFileName(rawName) {
  if (!rawName || typeof rawName !== 'string') {
    throw new AppError('File name is required', 400, 'INVALID_FILE_NAME');
  }
  if (rawName.includes('..') || rawName.includes('/') || rawName.includes('\\') || rawName.includes('\0')) {
    throw new AppError('Path traversal or illegal characters in filename', 400, 'UNSAFE_FILE_NAME');
  }
  const base = path.basename(rawName).trim().replace(/[^a-zA-Z0-9._-]/g, '_');
  if (!base || base.startsWith('.')) {
    throw new AppError('Invalid sanitized filename', 400, 'INVALID_FILE_NAME');
  }
  return base;
}

export function verifyMagicBytes(ext, buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    return { valid: false, reason: 'Empty file buffer' };
  }

  switch (ext) {
    case 'pdf':
      return buffer.subarray(0, 5).toString('ascii') === '%PDF-'
        ? { valid: true }
        : { valid: false, reason: 'Invalid PDF magic header (expected %PDF-)' };
    case 'png':
      return buffer.length >= 4 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47
        ? { valid: true }
        : { valid: false, reason: 'Invalid PNG signature' };
    case 'jpg':
    case 'jpeg':
      return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff
        ? { valid: true }
        : { valid: false, reason: 'Invalid JPEG signature' };
    case 'xlsx':
    case 'docx':
      return buffer.length >= 2 && buffer[0] === 0x50 && buffer[1] === 0x4b
        ? { valid: true }
        : { valid: false, reason: `Invalid ${ext.toUpperCase()} OOXML ZIP signature` };
    case 'csv':
    case 'txt': {
      // Reject binary NUL bytes or executable headers
      if (buffer.includes(0x00)) {
        return { valid: false, reason: 'Binary NUL bytes not permitted in text/CSV file' };
      }
      if (buffer.subarray(0, 2).toString('ascii') === 'MZ') {
        return { valid: false, reason: 'Executable MZ header rejected' };
      }
      return { valid: true };
    }
    default:
      return { valid: false, reason: `Unsupported extension: ${ext}` };
  }
}

export function validateUploadPolicy({ fileName, mimeType, buffer, maxAllowedBytes }) {
  const safeName = sanitizeFileName(fileName);
  const ext = path.extname(safeName).slice(1).toLowerCase();

  if (!ext || BLOCKED_EXTENSIONS.has(ext)) {
    throw new AppError(`File extension .${ext || 'unknown'} is blocked`, 400, 'BLOCKED_FILE_TYPE');
  }

  const policy = ALLOWED_POLICY[ext];
  if (!policy) {
    throw new AppError(`Unsupported file extension: .${ext}`, 400, 'UNSUPPORTED_FILE_TYPE');
  }

  if (mimeType && !policy.mimeTypes.includes(mimeType.toLowerCase())) {
    throw new AppError(`MIME type ${mimeType} does not match .${ext}`, 400, 'MIME_MISMATCH');
  }

  const effectiveLimit = maxAllowedBytes ? Math.min(policy.maxBytes, maxAllowedBytes) : policy.maxBytes;
  if (buffer && buffer.length > effectiveLimit) {
    throw new AppError(`File size ${buffer.length} exceeds limit ${effectiveLimit} bytes`, 413, 'FILE_TOO_LARGE');
  }

  if (buffer) {
    const sig = verifyMagicBytes(ext, buffer);
    if (!sig.valid) {
      throw new AppError(sig.reason, 400, 'INVALID_FILE_SIGNATURE');
    }
  }

  return { safeName, ext, mimeType: mimeType || policy.mimeTypes[0] };
}
