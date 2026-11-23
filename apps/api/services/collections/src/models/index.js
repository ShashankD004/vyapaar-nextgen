import { sequelize } from '../config/database.js';
import { CollectionCase } from './CollectionCase.js';
import { CollectionTask } from './CollectionTask.js';
import { CollectionActivity } from './CollectionActivity.js';
import { CollectionPromise } from './CollectionPromise.js';
import { CollectionDispute } from './CollectionDispute.js';
import { CollectionRule } from './CollectionRule.js';
import { CollectionRuleExecution } from './CollectionRuleExecution.js';
import { CollectionCaseHistory } from './CollectionCaseHistory.js';
import { CollectionSequence } from './CollectionSequence.js';
import { OutboxEvent } from './OutboxEvent.js';
import { ProcessedEvent } from './ProcessedEvent.js';

// Case Associations
CollectionCase.hasMany(CollectionTask, {
  foreignKey: 'collection_case_id',
  as: 'tasks',
  onDelete: 'CASCADE'
});
CollectionTask.belongsTo(CollectionCase, {
  foreignKey: 'collection_case_id',
  as: 'case'
});

CollectionCase.hasMany(CollectionActivity, {
  foreignKey: 'collection_case_id',
  as: 'activities',
  onDelete: 'CASCADE'
});
CollectionActivity.belongsTo(CollectionCase, {
  foreignKey: 'collection_case_id',
  as: 'case'
});

CollectionCase.hasMany(CollectionPromise, {
  foreignKey: 'collection_case_id',
  as: 'promises',
  onDelete: 'CASCADE'
});
CollectionPromise.belongsTo(CollectionCase, {
  foreignKey: 'collection_case_id',
  as: 'case'
});

CollectionCase.hasMany(CollectionDispute, {
  foreignKey: 'collection_case_id',
  as: 'disputes',
  onDelete: 'CASCADE'
});
CollectionDispute.belongsTo(CollectionCase, {
  foreignKey: 'collection_case_id',
  as: 'case'
});

CollectionCase.hasMany(CollectionCaseHistory, {
  foreignKey: 'collection_case_id',
  as: 'history',
  onDelete: 'CASCADE'
});
CollectionCaseHistory.belongsTo(CollectionCase, {
  foreignKey: 'collection_case_id',
  as: 'case'
});

// Rule Execution Associations
CollectionRule.hasMany(CollectionRuleExecution, {
  foreignKey: 'rule_id',
  as: 'executions',
  onDelete: 'CASCADE'
});
CollectionRuleExecution.belongsTo(CollectionRule, {
  foreignKey: 'rule_id',
  as: 'rule'
});

export {
  sequelize,
  CollectionCase,
  CollectionTask,
  CollectionActivity,
  CollectionPromise,
  CollectionDispute,
  CollectionRule,
  CollectionRuleExecution,
  CollectionCaseHistory,
  CollectionSequence,
  OutboxEvent,
  ProcessedEvent
};
