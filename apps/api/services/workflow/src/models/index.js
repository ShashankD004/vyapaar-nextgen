import { sequelize } from '../config/database.js';
import { WorkflowDefinition } from './WorkflowDefinition.js';
import { WorkflowInstance } from './WorkflowInstance.js';
import { WorkflowTask } from './WorkflowTask.js';
import { WorkflowDecision } from './WorkflowDecision.js';
import { WorkflowHistory } from './WorkflowHistory.js';
import { OutboxEvent } from './OutboxEvent.js';
import { ProcessedEvent } from './ProcessedEvent.js';

WorkflowDefinition.hasMany(WorkflowInstance, { foreignKey: 'definitionId', as: 'instances' });
WorkflowInstance.belongsTo(WorkflowDefinition, { foreignKey: 'definitionId', as: 'definition' });

WorkflowInstance.hasMany(WorkflowTask, { foreignKey: 'instanceId', as: 'tasks' });
WorkflowTask.belongsTo(WorkflowInstance, { foreignKey: 'instanceId', as: 'instance' });

WorkflowInstance.hasMany(WorkflowDecision, { foreignKey: 'instanceId', as: 'decisions' });
WorkflowTask.hasMany(WorkflowDecision, { foreignKey: 'taskId', as: 'decisions' });
WorkflowDecision.belongsTo(WorkflowTask, { foreignKey: 'taskId', as: 'task' });

WorkflowInstance.hasMany(WorkflowHistory, { foreignKey: 'instanceId', as: 'history' });
WorkflowHistory.belongsTo(WorkflowInstance, { foreignKey: 'instanceId', as: 'instance' });

export {
  sequelize,
  WorkflowDefinition,
  WorkflowInstance,
  WorkflowTask,
  WorkflowDecision,
  WorkflowHistory,
  OutboxEvent,
  ProcessedEvent
};
