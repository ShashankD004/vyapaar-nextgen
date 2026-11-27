import { ReportDefinition } from './ReportDefinition.js';
import { ReportExecution } from './ReportExecution.js';
import { ReportSchedule } from './ReportSchedule.js';
import { OutboxEvent } from './OutboxEvent.js';
import { ProcessedEvent } from './ProcessedEvent.js';

ReportDefinition.hasMany(ReportExecution, { foreignKey: 'report_definition_id', as: 'executions' });
ReportExecution.belongsTo(ReportDefinition, { foreignKey: 'report_definition_id', as: 'definition' });

ReportDefinition.hasMany(ReportSchedule, { foreignKey: 'report_definition_id', as: 'schedules' });
ReportSchedule.belongsTo(ReportDefinition, { foreignKey: 'report_definition_id', as: 'definition' });

export {
  ReportDefinition,
  ReportExecution,
  ReportSchedule,
  OutboxEvent,
  ProcessedEvent
};
