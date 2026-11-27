import { env } from '../config/env.js';
import { LocalStorageAdapter } from './local-storage.adapter.js';
import { S3StorageAdapter } from './s3-storage.adapter.js';

let activeAdapter = null;

export function getStorageAdapter() {
  if (activeAdapter) return activeAdapter;
  if (env.storageProvider === 's3') {
    activeAdapter = new S3StorageAdapter({
      bucket: env.s3Bucket,
      region: env.s3Region,
      endpoint: env.s3Endpoint
    });
  } else {
    activeAdapter = new LocalStorageAdapter(env.localStorageDir);
  }
  return activeAdapter;
}

export function setStorageAdapterForTest(adapter) {
  activeAdapter = adapter;
}
