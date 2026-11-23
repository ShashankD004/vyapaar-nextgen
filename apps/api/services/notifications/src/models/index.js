import { sequelize, withTransaction } from '../config/database.js';
import { Notification } from './Notification.js';
import { NotificationPreference } from './NotificationPreference.js';
import { OutboxEvent } from './OutboxEvent.js';
import { ProcessedEvent } from './ProcessedEvent.js';

export {
  sequelize,
  withTransaction,
  Notification,
  NotificationPreference,
  OutboxEvent,
  ProcessedEvent
};
