import { sequelize } from '../config/database.js';
import { CommunicationTemplate } from './CommunicationTemplate.js';
import { CommunicationRequest } from './CommunicationRequest.js';
import { CommunicationDeliveryAttempt } from './CommunicationDeliveryAttempt.js';
import { CustomerCommunicationPreference } from './CustomerCommunicationPreference.js';
import { CommunicationActivity } from './CommunicationActivity.js';
import { CommunicationSequence } from './CommunicationSequence.js';
import { OutboxEvent } from './OutboxEvent.js';
import { ProcessedEvent } from './ProcessedEvent.js';

// Associations
CommunicationRequest.belongsTo(CommunicationTemplate, {
  foreignKey: 'template_id',
  as: 'template'
});

CommunicationTemplate.hasMany(CommunicationRequest, {
  foreignKey: 'template_id',
  as: 'requests'
});

CommunicationRequest.hasMany(CommunicationDeliveryAttempt, {
  foreignKey: 'communication_id',
  as: 'attempts'
});

CommunicationDeliveryAttempt.belongsTo(CommunicationRequest, {
  foreignKey: 'communication_id',
  as: 'communication'
});

CommunicationRequest.hasMany(CommunicationActivity, {
  foreignKey: 'communication_id',
  as: 'activities'
});

CommunicationActivity.belongsTo(CommunicationRequest, {
  foreignKey: 'communication_id',
  as: 'communication'
});

export {
  sequelize,
  CommunicationTemplate,
  CommunicationRequest,
  CommunicationDeliveryAttempt,
  CustomerCommunicationPreference,
  CommunicationActivity,
  CommunicationSequence,
  OutboxEvent,
  ProcessedEvent
};
