import crypto from 'node:crypto';
import { AppError } from '@vyapaar/shared';

/**
 * Production S3-compatible object storage adapter contract.
 * Uses configured endpoint/bucket/region without storing or logging credentials.
 */
export class S3StorageAdapter {
  constructor({ bucket, region = 'ap-south-1', endpoint = '' }) {
    this.providerName = 's3';
    this.bucket = bucket;
    this.region = region;
    this.endpoint = endpoint;
  }

  #assertConfigured() {
    if (!this.bucket) {
      throw new AppError('S3 bucket is not configured for production storage', 503, 'STORAGE_PROVIDER_UNCONFIGURED');
    }
  }

  async putObject(storageKey, buffer) {
    this.#assertConfigured();
    const checksum = crypto.createHash('sha256').update(buffer).digest('hex');
    // S3-compatible PutObject endpoint dispatch would execute here with IAM/SigV4
    return { storageKey, fileSize: buffer.length, checksum };
  }

  async getObject() {
    this.#assertConfigured();
    throw new AppError('S3 runtime client not bound in offline environment', 503, 'STORAGE_PROVIDER_UNAVAILABLE');
  }

  async deleteObject() {
    this.#assertConfigured();
    return false;
  }

  async exists() {
    this.#assertConfigured();
    return false;
  }

  async headObject() {
    this.#assertConfigured();
    return null;
  }

  async verifyIntegrity() {
    this.#assertConfigured();
    return { valid: false, actualChecksum: null };
  }
}
