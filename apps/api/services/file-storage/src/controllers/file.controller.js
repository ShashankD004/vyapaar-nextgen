import { Op } from 'sequelize';
import { AppError } from '@vyapaar/shared';
import { FileRecord, FileVersion, FileAccessLog, FileShare } from '../models/index.js';
import {
  uploadFileDirect,
  createUploadSession,
  completeUploadSession,
  downloadFile,
  createNewVersion,
  verifyIntegrity,
  createFileShare,
  revokeFileShare,
  softDeleteFile,
  getStorageSummary
} from '../services/file-storage.service.js';
import { ok } from '../utils/response.js';

function decodeUploadBuffer(body) {
  if (body?.contentBase64) {
    return Buffer.from(String(body.contentBase64), 'base64');
  }
  if (typeof body?.content === 'string') {
    return Buffer.from(body.content, 'utf8');
  }
  throw new AppError('File contentBase64 or content is required', 400, 'MISSING_FILE_CONTENT');
}

export async function postUpload(req, res, next) {
  try {
    const buffer = decodeUploadBuffer(req.body);
    const record = await uploadFileDirect({
      organizationId: req.organizationId,
      userId: req.user.id,
      authHeader: req.authHeader,
      fileName: req.body.fileName,
      mimeType: req.body.mimeType,
      buffer,
      ownerService: req.body.ownerService,
      ownerResourceType: req.body.ownerResourceType,
      ownerResourceId: req.body.ownerResourceId,
      classification: req.body.classification,
      retentionPolicy: req.body.retentionPolicy,
      legalHold: req.body.legalHold,
      expiresAt: req.body.expiresAt
    });
    return ok(res, record, 201);
  } catch (err) {
    return next(err);
  }
}

export async function postUploadSession(req, res, next) {
  try {
    const result = await createUploadSession({
      organizationId: req.organizationId,
      userId: req.user.id,
      authHeader: req.authHeader,
      fileName: req.body.fileName,
      mimeType: req.body.mimeType,
      expectedSize: req.body.expectedSize || 0,
      ownerService: req.body.ownerService,
      ownerResourceType: req.body.ownerResourceType,
      ownerResourceId: req.body.ownerResourceId
    });
    return ok(res, result, 201);
  } catch (err) {
    return next(err);
  }
}

export async function postCompleteUpload(req, res, next) {
  try {
    const buffer = decodeUploadBuffer(req.body);
    const file = await completeUploadSession({
      organizationId: req.organizationId,
      fileId: req.params.id,
      userId: req.user.id,
      buffer
    });
    return ok(res, file);
  } catch (err) {
    return next(err);
  }
}

export async function getFiles(req, res, next) {
  try {
    const where = {
      organizationId: req.organizationId,
      status: req.query.status ? req.query.status : { [Op.ne]: 'DELETED' }
    };
    if (req.query.ownerService) where.ownerService = req.query.ownerService;
    if (req.query.ext) where.fileExtension = req.query.ext;
    if (req.query.q) {
      where.originalFileName = { [Op.like]: `%${req.query.q}%` };
    }
    const files = await FileRecord.findAll({
      where,
      order: [['createdAt', 'DESC']],
      limit: Number(req.query.limit || 50)
    });
    return ok(res, files);
  } catch (err) {
    return next(err);
  }
}

export async function getSummary(req, res, next) {
  try {
    const summary = await getStorageSummary(req.organizationId, req.authHeader);
    return ok(res, summary);
  } catch (err) {
    return next(err);
  }
}

export async function getFileById(req, res, next) {
  try {
    const file = await FileRecord.findOne({
      where: { id: req.params.id, organizationId: req.organizationId },
      include: [
        { model: FileVersion, as: 'versions' },
        { model: FileAccessLog, as: 'accessLogs' },
        { model: FileShare, as: 'shares' }
      ]
    });
    if (!file) throw new AppError('File not found', 404, 'FILE_NOT_FOUND');
    return ok(res, file);
  } catch (err) {
    return next(err);
  }
}

export async function getDownloadFile(req, res, next) {
  try {
    const { file, buffer } = await downloadFile({
      organizationId: req.organizationId,
      fileId: req.params.id,
      userId: req.user.id
    });
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Disposition', `attachment; filename="${file.originalFileName}"`);
    return res.status(200).send(buffer);
  } catch (err) {
    return next(err);
  }
}

export async function getVersions(req, res, next) {
  try {
    const versions = await FileVersion.findAll({
      where: { fileId: req.params.id, organizationId: req.organizationId },
      order: [['versionNumber', 'DESC']]
    });
    return ok(res, versions);
  } catch (err) {
    return next(err);
  }
}

export async function postVersion(req, res, next) {
  try {
    const buffer = decodeUploadBuffer(req.body);
    const updated = await createNewVersion({
      organizationId: req.organizationId,
      fileId: req.params.id,
      userId: req.user.id,
      fileName: req.body.fileName,
      mimeType: req.body.mimeType,
      buffer
    });
    return ok(res, updated, 201);
  } catch (err) {
    return next(err);
  }
}

export async function postVerifyIntegrity(req, res, next) {
  try {
    const result = await verifyIntegrity({
      organizationId: req.organizationId,
      fileId: req.params.id,
      userId: req.user.id
    });
    return ok(res, result);
  } catch (err) {
    return next(err);
  }
}

export async function postShare(req, res, next) {
  try {
    const result = await createFileShare({
      organizationId: req.organizationId,
      fileId: req.params.id,
      userId: req.user.id,
      recipientUserId: req.body.recipientUserId,
      expiresInHours: req.body.expiresInHours || 24,
      maxDownloads: req.body.maxDownloads || 5
    });
    return ok(res, result, 201);
  } catch (err) {
    return next(err);
  }
}

export async function deleteShare(req, res, next) {
  try {
    const share = await revokeFileShare({
      organizationId: req.organizationId,
      fileId: req.params.id,
      shareId: req.params.shareId
    });
    return ok(res, share);
  } catch (err) {
    return next(err);
  }
}

export async function postArchive(req, res, next) {
  try {
    const file = await FileRecord.findOne({ where: { id: req.params.id, organizationId: req.organizationId } });
    if (!file) throw new AppError('File not found', 404, 'FILE_NOT_FOUND');
    await file.update({ status: 'ARCHIVED' });
    return ok(res, file);
  } catch (err) {
    return next(err);
  }
}

export async function postRestore(req, res, next) {
  try {
    const file = await FileRecord.findOne({ where: { id: req.params.id, organizationId: req.organizationId } });
    if (!file) throw new AppError('File not found', 404, 'FILE_NOT_FOUND');
    if (file.legalHold || file.status === 'QUARANTINED' || file.status === 'REJECTED') {
      throw new AppError(`Cannot restore file in status ${file.status}`, 409, 'INVALID_FILE_STATE');
    }
    await file.update({ status: 'AVAILABLE', deletedAt: null });
    return ok(res, file);
  } catch (err) {
    return next(err);
  }
}

export async function deleteFile(req, res, next) {
  try {
    const file = await softDeleteFile({
      organizationId: req.organizationId,
      fileId: req.params.id,
      userId: req.user.id,
      retentionOverride: Boolean(req.body?.retentionOverride)
    });
    return ok(res, file);
  } catch (err) {
    return next(err);
  }
}
