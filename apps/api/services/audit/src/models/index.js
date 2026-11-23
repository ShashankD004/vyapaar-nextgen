import { sequelize, withTransaction } from '../config/database.js';
import { AuditEvent } from './AuditEvent.js';
import { AuditIntegrityCheckpoint } from './AuditIntegrityCheckpoint.js';
import { OutboxEvent } from './OutboxEvent.js';
import { ProcessedEvent } from './ProcessedEvent.js';

export {
  sequelize,
  withTransaction,
  AuditEvent,
  AuditIntegrityCheckpoint,
  OutboxEvent,
  ProcessedEvent
};
