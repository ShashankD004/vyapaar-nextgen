import { sequelize } from '../config/database.js';
import { FileRecord } from './FileRecord.js';
import { FileVersion } from './FileVersion.js';
import { UploadSession } from './UploadSession.js';
import { FileShare } from './FileShare.js';
import { FileAccessLog } from './FileAccessLog.js';
import { OutboxEvent } from './OutboxEvent.js';
import { ProcessedEvent } from './ProcessedEvent.js';

FileRecord.hasMany(FileVersion, { foreignKey: 'fileId', as: 'versions' });
FileVersion.belongsTo(FileRecord, { foreignKey: 'fileId', as: 'file' });

FileRecord.hasMany(UploadSession, { foreignKey: 'fileId', as: 'uploadSessions' });
FileRecord.hasMany(FileShare, { foreignKey: 'fileId', as: 'shares' });
FileRecord.hasMany(FileAccessLog, { foreignKey: 'fileId', as: 'accessLogs' });

export {
  sequelize,
  FileRecord,
  FileVersion,
  UploadSession,
  FileShare,
  FileAccessLog,
  OutboxEvent,
  ProcessedEvent
};
