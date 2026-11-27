import { randomUUID, createHash } from 'crypto';
import { Op } from 'sequelize';
import { AppError } from '@vyapaar/shared';
import {
  sequelize,
  FileRecord,
  FileVersion,
  UploadSession,
  FileShare,
  FileAccessLog
} from '../models/index.js';
import { env } from '../config/env.js';
import { getStorageAdapter } from '../storage-adapters/storage-factory.js';
import { validateUploadPolicy } from '../security/file-validator.js';
import { scanFileBuffer } from '../security/malware-scanner.js';
import { enforceStorageQuota, calculateOrganizationStorageUsage, getOrganizationStorageQuota } from './quota.service.js';
import { FILE_EVENTS } from '../events/file.events.js';
import { recordOutboxEvent } from '../events/file.publisher.js';

function buildStorageKey(organizationId, ext) {
  const now = new Date();
  const yyyy = now.getUTCFullYear();
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
  return `${organizationId}/${yyyy}/${mm}/${randomUUID()}.${ext}`;
}

export async function uploadFileDirect({
  organizationId,
  userId,
  authHeader,
  fileName,
  mimeType,
  buffer,
  ownerService = 'general',
  ownerResourceType = null,
  ownerResourceId = null,
  classification = 'internal',
  retentionPolicy = 'standard',
  legalHold = false,
  expiresAt = null
}) {
  const adapter = getStorageAdapter();
  const { safeName, ext, mimeType: resolvedMime } = validateUploadPolicy({
    fileName,
    mimeType,
    buffer,
    maxAllowedBytes: env.defaultMaxFileBytes
  });

  await enforceStorageQuota(organizationId, buffer.length, authHeader);

  const storageKey = buildStorageKey(organizationId, ext);
  const stored = await adapter.putObject(storageKey, buffer);
  const scan = await scanFileBuffer({ buffer, fileName: safeName, mimeType: resolvedMime });

  const isQuarantined = scan.scanStatus === 'scan_quarantined';
  const isScanError = scan.scanStatus === 'scan_error';
  const finalStatus = isQuarantined ? 'QUARANTINED' : isScanError ? 'REJECTED' : 'AVAILABLE';

  return sequelize.transaction(async (transaction) => {
    const record = await FileRecord.create(
      {
        organizationId,
        uploadedBy: userId,
        ownerService,
        ownerResourceType,
        ownerResourceId: ownerResourceId ? String(ownerResourceId) : null,
        originalFileName: safeName,
        storedFileName: `${randomUUID()}.${ext}`,
        storageProvider: adapter.providerName,
        storageKey: stored.storageKey,
        mimeType: resolvedMime,
        fileExtension: ext,
        fileSize: stored.fileSize,
        checksumAlgorithm: 'sha256',
        checksum: stored.checksum,
        lastVerifiedAt: new Date(),
        lastVerificationResult: 'MATCH',
        status: finalStatus,
        validationStatus: 'validated_structural_only',
        scanStatus: scan.scanStatus,
        scanCheckedAt: scan.checkedAt,
        rejectionReason: isQuarantined || isScanError ? scan.reason : null,
        classification,
        retentionPolicy,
        legalHold: Boolean(legalHold),
        currentVersion: 1,
        expiresAt: expiresAt ? new Date(expiresAt) : null
      },
      { transaction }
    );

    await FileVersion.create(
      {
        organizationId,
        fileId: record.id,
        versionNumber: 1,
        storageKey: stored.storageKey,
        fileSize: stored.fileSize,
        checksum: stored.checksum,
        uploadedBy: userId
      },
      { transaction }
    );

    await FileAccessLog.create(
      {
        organizationId,
        fileId: record.id,
        actorUserId: userId,
        action: 'UPLOAD',
        outcome: finalStatus === 'AVAILABLE' ? 'SUCCESS' : finalStatus,
        details: { fileSize: stored.fileSize, scanStatus: scan.scanStatus }
      },
      { transaction }
    );

    await recordOutboxEvent({
      organizationId,
      aggregateId: record.id,
      eventType:
        finalStatus === 'AVAILABLE'
          ? FILE_EVENTS.AVAILABLE
          : isQuarantined
            ? FILE_EVENTS.QUARANTINED
            : FILE_EVENTS.REJECTED,
      data: {
        fileId: record.id,
        ownerService,
        ownerResourceId,
        fileSize: stored.fileSize,
        checksum: stored.checksum,
        scanStatus: scan.scanStatus
      },
      transaction
    });

    return record;
  });
}

export async function createUploadSession({
  organizationId,
  userId,
  authHeader,
  fileName,
  mimeType,
  expectedSize,
  ownerService = 'general',
  ownerResourceType = null,
  ownerResourceId = null
}) {
  const { safeName, ext, mimeType: resolvedMime } = validateUploadPolicy({
    fileName,
    mimeType,
    buffer: null,
    maxAllowedBytes: env.defaultMaxFileBytes
  });

  if (Number(expectedSize) > env.defaultMaxFileBytes) {
    throw new AppError(`Expected size ${expectedSize} exceeds limit ${env.defaultMaxFileBytes}`, 413, 'FILE_TOO_LARGE');
  }

  return sequelize.transaction(async (transaction) => {
    await enforceStorageQuota(organizationId, Number(expectedSize), authHeader, transaction);
    const storageKey = buildStorageKey(organizationId, ext);
    const file = await FileRecord.create(
      {
        organizationId,
        uploadedBy: userId,
        ownerService,
        ownerResourceType,
        ownerResourceId: ownerResourceId ? String(ownerResourceId) : null,
        originalFileName: safeName,
        storedFileName: `${randomUUID()}.${ext}`,
        storageProvider: getStorageAdapter().providerName,
        storageKey,
        mimeType: resolvedMime,
        fileExtension: ext,
        fileSize: Number(expectedSize),
        status: 'PENDING_UPLOAD',
        validationStatus: 'pending',
        scanStatus: 'scan_unavailable'
      },
      { transaction }
    );

    const session = await UploadSession.create(
      {
        organizationId,
        fileId: file.id,
        uploadedBy: userId,
        reservedBytes: Number(expectedSize),
        status: 'PENDING',
        expiresAt: new Date(Date.now() + 30 * 60 * 1000)
      },
      { transaction }
    );

    return { session, file };
  });
}

export async function completeUploadSession({ organizationId, fileId, userId, buffer }) {
  const file = await FileRecord.findOne({ where: { id: fileId, organizationId } });
  if (!file) throw new AppError('File record not found', 404, 'FILE_NOT_FOUND');
  if (file.status !== 'PENDING_UPLOAD') {
    throw new AppError(`File is not in PENDING_UPLOAD state`, 409, 'INVALID_FILE_STATE');
  }

  const adapter = getStorageAdapter();
  try {
    validateUploadPolicy({
      fileName: file.originalFileName,
      mimeType: file.mimeType,
      buffer,
      maxAllowedBytes: env.defaultMaxFileBytes
    });
  } catch (err) {
    await file.update({ status: 'REJECTED', rejectionReason: err.message });
    await UploadSession.update({ status: 'ABORTED' }, { where: { fileId: file.id } });
    throw err;
  }

  const stored = await adapter.putObject(file.storageKey, buffer);
  const scan = await scanFileBuffer({ buffer, fileName: file.originalFileName, mimeType: file.mimeType });
  const finalStatus = scan.scanStatus === 'scan_quarantined' ? 'QUARANTINED' : 'AVAILABLE';

  await file.update({
    fileSize: stored.fileSize,
    checksum: stored.checksum,
    status: finalStatus,
    validationStatus: 'validated_structural_only',
    scanStatus: scan.scanStatus,
    scanCheckedAt: scan.checkedAt,
    lastVerifiedAt: new Date(),
    lastVerificationResult: 'MATCH'
  });
  await UploadSession.update({ status: 'COMPLETED' }, { where: { fileId: file.id } });
  await FileVersion.create({
    organizationId,
    fileId: file.id,
    versionNumber: 1,
    storageKey: stored.storageKey,
    fileSize: stored.fileSize,
    checksum: stored.checksum,
    uploadedBy: userId
  });
  return file;
}

export async function downloadFile({ organizationId, fileId, userId }) {
  const file = await FileRecord.findOne({ where: { id: fileId, organizationId } });
  if (!file) throw new AppError('File not found', 404, 'FILE_NOT_FOUND');

  if (file.status !== 'AVAILABLE') {
    throw new AppError(`File cannot be downloaded in status "${file.status}"`, 403, 'FILE_UNAVAILABLE');
  }
  if (file.expiresAt && new Date(file.expiresAt) < new Date()) {
    await file.update({ status: 'EXPIRED' });
    throw new AppError('File has expired and is no longer available for download', 410, 'FILE_EXPIRED');
  }

  const adapter = getStorageAdapter();
  const buffer = await adapter.getObject(file.storageKey);
  if (file.checksum) {
    const actual = createHash('sha256').update(buffer).digest('hex');
    if (actual !== file.checksum) {
      await file.update({ lastVerifiedAt: new Date(), lastVerificationResult: 'MISMATCH' });
      throw new AppError('File integrity verification failed', 500, 'CHECKSUM_MISMATCH');
    }
  }

  await FileAccessLog.create({
    organizationId,
    fileId: file.id,
    actorUserId: userId,
    action: 'DOWNLOAD',
    outcome: 'SUCCESS'
  });

  return { file, buffer };
}

export async function createNewVersion({ organizationId, fileId, userId, fileName, mimeType, buffer }) {
  const file = await FileRecord.findOne({ where: { id: fileId, organizationId } });
  if (!file) throw new AppError('File not found', 404, 'FILE_NOT_FOUND');

  if (['invoices', 'credit_notes'].includes(file.ownerService)) {
    throw new AppError(
      'Issued financial documents cannot be overwritten via direct file versioning; issue a correction through the owning service',
      409,
      'IMMUTABLE_FINANCIAL_DOCUMENT'
    );
  }

  const { ext } = validateUploadPolicy({
    fileName: fileName || file.originalFileName,
    mimeType: mimeType || file.mimeType,
    buffer,
    maxAllowedBytes: env.defaultMaxFileBytes
  });

  const adapter = getStorageAdapter();
  const storageKey = buildStorageKey(organizationId, ext);
  const stored = await adapter.putObject(storageKey, buffer);
  const nextVersion = Number(file.currentVersion || 1) + 1;

  return sequelize.transaction(async (transaction) => {
    await FileVersion.create(
      {
        organizationId,
        fileId: file.id,
        versionNumber: nextVersion,
        storageKey: stored.storageKey,
        fileSize: stored.fileSize,
        checksum: stored.checksum,
        uploadedBy: userId
      },
      { transaction }
    );

    await file.update(
      {
        storageKey: stored.storageKey,
        fileSize: stored.fileSize,
        checksum: stored.checksum,
        currentVersion: nextVersion,
        lastVerifiedAt: new Date(),
        lastVerificationResult: 'MATCH'
      },
      { transaction }
    );

    return file;
  });
}

export async function verifyIntegrity({ organizationId, fileId, userId }) {
  const file = await FileRecord.findOne({ where: { id: fileId, organizationId } });
  if (!file) throw new AppError('File not found', 404, 'FILE_NOT_FOUND');

  const adapter = getStorageAdapter();
  const result = await adapter.verifyIntegrity(file.storageKey, file.checksum);
  await file.update({
    lastVerifiedAt: new Date(),
    lastVerificationResult: result.valid ? 'MATCH' : 'MISMATCH'
  });

  await FileAccessLog.create({
    organizationId,
    fileId: file.id,
    actorUserId: userId,
    action: 'VERIFY_INTEGRITY',
    outcome: result.valid ? 'MATCH' : 'MISMATCH'
  });

  await recordOutboxEvent({
    organizationId,
    aggregateId: file.id,
    eventType: FILE_EVENTS.INTEGRITY_VERIFIED,
    data: { fileId: file.id, valid: result.valid, checksum: result.actualChecksum }
  });

  return { fileId: file.id, valid: result.valid, expectedChecksum: file.checksum, actualChecksum: result.actualChecksum };
}

export async function createFileShare({ organizationId, fileId, userId, recipientUserId = null, expiresInHours = 24, maxDownloads = 5 }) {
  const file = await FileRecord.findOne({ where: { id: fileId, organizationId } });
  if (!file) throw new AppError('File not found', 404, 'FILE_NOT_FOUND');
  if (file.status !== 'AVAILABLE') throw new AppError('Only AVAILABLE files can be shared', 409, 'FILE_UNAVAILABLE');

  const rawToken = randomUUID() + randomUUID().replace(/-/g, '');
  const shareTokenHash = createHash('sha256').update(rawToken).digest('hex');

  const share = await FileShare.create({
    organizationId,
    fileId: file.id,
    createdBy: userId,
    recipientUserId,
    shareTokenHash,
    maxDownloads,
    expiresAt: new Date(Date.now() + Number(expiresInHours) * 3600 * 1000)
  });

  return { share, shareToken: rawToken };
}

export async function revokeFileShare({ organizationId, fileId, shareId }) {
  const share = await FileShare.findOne({ where: { id: shareId, fileId, organizationId } });
  if (!share) throw new AppError('File share not found', 404, 'SHARE_NOT_FOUND');
  await share.update({ revokedAt: new Date() });
  return share;
}

export async function softDeleteFile({ organizationId, fileId, userId, retentionOverride = false }) {
  const file = await FileRecord.findOne({ where: { id: fileId, organizationId } });
  if (!file) throw new AppError('File not found', 404, 'FILE_NOT_FOUND');

  if (file.status === 'DELETED') return file; // idempotent

  if (file.legalHold) {
    throw new AppError('File is under legal hold and cannot be deleted', 409, 'LEGAL_HOLD_ACTIVE');
  }
  if (['invoices', 'credit_notes'].includes(file.ownerService) && !retentionOverride) {
    throw new AppError(
      'Financial document files require explicit authorized retention override to delete',
      409,
      'RETENTION_PROTECTED'
    );
  }

  await file.update({ status: 'DELETED', deletedAt: new Date() });
  await FileAccessLog.create({
    organizationId,
    fileId: file.id,
    actorUserId: userId,
    action: 'DELETE',
    outcome: 'SUCCESS'
  });
  await recordOutboxEvent({
    organizationId,
    aggregateId: file.id,
    eventType: FILE_EVENTS.DELETED,
    data: { fileId: file.id, fileSize: Number(file.fileSize || 0) }
  });

  return file;
}

export async function getStorageSummary(organizationId, authHeader) {
  const [files, usage, quota] = await Promise.all([
    FileRecord.findAll({ where: { organizationId } }),
    calculateOrganizationStorageUsage(organizationId),
    getOrganizationStorageQuota(organizationId, authHeader)
  ]);

  return {
    totalFiles: files.filter((f) => f.status !== 'DELETED').length,
    availableFiles: files.filter((f) => f.status === 'AVAILABLE').length,
    pendingFiles: files.filter((f) => f.status === 'PENDING_UPLOAD').length,
    rejectedFiles: files.filter((f) => f.status === 'REJECTED').length,
    quarantinedFiles: files.filter((f) => f.status === 'QUARANTINED').length,
    usedBytes: usage.totalBytes,
    quotaBytes: quota.quotaBytes,
    unlimited: Boolean(quota.unlimited)
  };
}
