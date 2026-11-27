import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { AppError } from '@vyapaar/shared';

export class LocalStorageAdapter {
  constructor(baseDir) {
    this.providerName = 'local';
    this.baseDir = path.resolve(baseDir);
  }

  #resolveSafe(storageKey) {
    if (!storageKey || typeof storageKey !== 'string' || storageKey.includes('..') || path.isAbsolute(storageKey)) {
      throw new AppError('Invalid storage key', 400, 'INVALID_STORAGE_KEY');
    }
    const resolved = path.resolve(this.baseDir, storageKey);
    if (!resolved.startsWith(this.baseDir + path.sep)) {
      throw new AppError('Storage path traversal blocked', 403, 'PATH_TRAVERSAL_BLOCKED');
    }
    return resolved;
  }

  async putObject(storageKey, buffer) {
    const fullPath = this.#resolveSafe(storageKey);
    await fs.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.writeFile(fullPath, buffer);
    const checksum = crypto.createHash('sha256').update(buffer).digest('hex');
    return { storageKey, fileSize: buffer.length, checksum };
  }

  async getObject(storageKey) {
    const fullPath = this.#resolveSafe(storageKey);
    try {
      return await fs.readFile(fullPath);
    } catch {
      throw new AppError('Stored object not found', 404, 'OBJECT_NOT_FOUND');
    }
  }

  async deleteObject(storageKey) {
    const fullPath = this.#resolveSafe(storageKey);
    try {
      await fs.unlink(fullPath);
      return true;
    } catch {
      return false;
    }
  }

  async exists(storageKey) {
    const fullPath = this.#resolveSafe(storageKey);
    try {
      await fs.access(fullPath);
      return true;
    } catch {
      return false;
    }
  }

  async headObject(storageKey) {
    const fullPath = this.#resolveSafe(storageKey);
    const stat = await fs.stat(fullPath);
    return { size: stat.size, lastModified: stat.mtime };
  }

  async verifyIntegrity(storageKey, expectedChecksum) {
    const buffer = await this.getObject(storageKey);
    const actualChecksum = crypto.createHash('sha256').update(buffer).digest('hex');
    return { valid: actualChecksum === expectedChecksum, actualChecksum };
  }
}
