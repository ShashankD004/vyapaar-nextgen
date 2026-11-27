export const REPORT_EVENT_TYPES = Object.freeze({
  DEFINITION_CREATED: 'vyapaar.report.definition_created',
  EXECUTED: 'vyapaar.report.executed',
  EXECUTION_FAILED: 'vyapaar.report.execution_failed',
  SCHEDULE_CREATED: 'vyapaar.report.schedule_created',
  SCHEDULE_UPDATED: 'vyapaar.report.schedule_updated',
  SCHEDULE_EXECUTED: 'vyapaar.report.schedule_executed',
  DOWNLOADED: 'vyapaar.report.downloaded'
});

export const REPORT_ROUTING_KEYS = Object.freeze({
  [REPORT_EVENT_TYPES.DEFINITION_CREATED]: 'report.definition_created.v1',
  [REPORT_EVENT_TYPES.EXECUTED]: 'report.executed.v1',
  [REPORT_EVENT_TYPES.EXECUTION_FAILED]: 'report.execution_failed.v1',
  [REPORT_EVENT_TYPES.SCHEDULE_CREATED]: 'report.schedule_created.v1',
  [REPORT_EVENT_TYPES.SCHEDULE_UPDATED]: 'report.schedule_updated.v1',
  [REPORT_EVENT_TYPES.SCHEDULE_EXECUTED]: 'report.schedule_executed.v1',
  [REPORT_EVENT_TYPES.DOWNLOADED]: 'report.downloaded.v1'
});
