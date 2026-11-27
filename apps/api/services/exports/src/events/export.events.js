export const EXPORT_EVENT_TYPES = Object.freeze({
  REQUESTED: 'vyapaar.export.requested',
  PROCESSING: 'vyapaar.export.processing',
  COMPLETED: 'vyapaar.export.completed',
  FAILED: 'vyapaar.export.failed',
  CANCELLED: 'vyapaar.export.cancelled',
  DOWNLOADED: 'vyapaar.export.downloaded',
  UNAUTHORIZED_ATTEMPT: 'vyapaar.export.unauthorized_attempt'
});

export const EXPORT_ROUTING_KEYS = Object.freeze({
  [EXPORT_EVENT_TYPES.REQUESTED]: 'export.requested.v1',
  [EXPORT_EVENT_TYPES.PROCESSING]: 'export.processing.v1',
  [EXPORT_EVENT_TYPES.COMPLETED]: 'export.completed.v1',
  [EXPORT_EVENT_TYPES.FAILED]: 'export.failed.v1',
  [EXPORT_EVENT_TYPES.CANCELLED]: 'export.cancelled.v1',
  [EXPORT_EVENT_TYPES.DOWNLOADED]: 'export.downloaded.v1',
  [EXPORT_EVENT_TYPES.UNAUTHORIZED_ATTEMPT]: 'export.unauthorized_attempt.v1'
});
