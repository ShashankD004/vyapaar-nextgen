import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { ForbiddenError, NotFoundError } from '@vyapaar/shared';
import { config } from '../config/env.js';

/**
 * Private, tenant-scoped file storage adapter with SHA-256 checksums,
 * path-traversal defense, and retention expiry cleanup.
 */
export class ExportStorageService {
  constructor(baseDir = config.storage.dir) {
    this.baseDir = path.resolve(baseDir);
  }

  #resolveSafePath(storageKey) {
    if (!storageKey || typeof storageKey !== 'string' || storageKey.includes('..')) {
      throw new ForbiddenError('Invalid storage key');
    }
    const resolved = path.resolve(this.baseDir, storageKey);
    if (!resolved.startsWith(this.baseDir + path.sep)) {
      throw new ForbiddenError('Storage path traversal blocked');
    }
    return resolved;
  }

  async saveFile(organizationId, jobId, ext, buffer) {
    const safeOrg = String(organizationId).replace(/[^a-zA-Z0-9-]/g, '');
    const safeJob = String(jobId).replace(/[^a-zA-Z0-9-]/g, '');
    const storageKey = `${safeOrg}/${safeJob}.${ext}`;
    const fullPath = this.#resolveSafePath(storageKey);

    await fs.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.writeFile(fullPath, buffer);

    const checksum = crypto.createHash('sha256').update(buffer).digest('hex');
    return {
      storageKey,
      fileSize: buffer.length,
      checksum
    };
  }

  async readFile(organizationId, storageKey, expectedChecksum = null) {
    if (!String(storageKey).startsWith(`${organizationId}/`)) {
      throw new ForbiddenError('Access denied: storage key does not belong to organization');
    }
    const fullPath = this.#resolveSafePath(storageKey);
    let buffer;
    try {
      buffer = await fs.readFile(fullPath);
    } catch (_err) {
      throw new NotFoundError('Export file is no longer available in storage');
    }

    if (expectedChecksum) {
      const actualChecksum = crypto.createHash('sha256').update(buffer).digest('hex');
      if (actualChecksum !== expectedChecksum) {
        throw new Error('Export file checksum mismatch — integrity check failed');
      }
    }

    return buffer;
  }

  async deleteFile(storageKey) {
    if (!storageKey) return;
    try {
      const fullPath = this.#resolveSafePath(storageKey);
      await fs.unlink(fullPath);
    } catch (_err) {
      // File already removed
    }
  }
}

export const exportStorageService = new ExportStorageService();
