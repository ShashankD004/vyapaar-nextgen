/* global setImmediate, clearImmediate */
import { logger } from '@vyapaar/shared';
import { exportService } from '../services/export.service.js';

const pendingTimers = new Set();

/**
 * Bounded async background export job queue.
 * Coordinates asynchronous processing without blocking HTTP request handlers.
 */
export class ExportJobQueue {
  async enqueue(jobId) {
    const timer = setImmediate(async () => {
      pendingTimers.delete(timer);
      try {
        await exportService.processExportJob(jobId);
      } catch (err) {
        logger.error({ err: err.message, jobId }, 'Unhandled export job worker error');
      }
    });
    pendingTimers.add(timer);
  }

  async shutdown() {
    for (const t of pendingTimers) {
      clearImmediate(t);
    }
    pendingTimers.clear();
  }
}

export const exportJobQueue = new ExportJobQueue();
