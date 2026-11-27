import { CreditNote } from './CreditNote.js';
import { CreditNoteLine } from './CreditNoteLine.js';
import { CreditNoteTaxSnapshot } from './CreditNoteTaxSnapshot.js';
import { CreditNoteApplication } from './CreditNoteApplication.js';
import { CreditNoteApprovalConfig } from './CreditNoteApprovalConfig.js';
import { CreditNoteNumberSequence } from './CreditNoteNumberSequence.js';
import { CreditNoteActivity } from './CreditNoteActivity.js';
import { OutboxEvent } from './OutboxEvent.js';
import { ProcessedEvent } from './ProcessedEvent.js';

CreditNote.hasMany(CreditNoteLine, { foreignKey: 'credit_note_id', as: 'lines', onDelete: 'CASCADE' });
CreditNoteLine.belongsTo(CreditNote, { foreignKey: 'credit_note_id', as: 'creditNote' });

CreditNote.hasMany(CreditNoteTaxSnapshot, {
  foreignKey: 'credit_note_id',
  as: 'taxSnapshots',
  onDelete: 'CASCADE'
});
CreditNoteTaxSnapshot.belongsTo(CreditNote, { foreignKey: 'credit_note_id', as: 'creditNote' });

CreditNote.hasMany(CreditNoteApplication, {
  foreignKey: 'credit_note_id',
  as: 'applications',
  onDelete: 'CASCADE'
});
CreditNoteApplication.belongsTo(CreditNote, { foreignKey: 'credit_note_id', as: 'creditNote' });

CreditNote.hasMany(CreditNoteActivity, {
  foreignKey: 'credit_note_id',
  as: 'activities',
  onDelete: 'CASCADE'
});
CreditNoteActivity.belongsTo(CreditNote, { foreignKey: 'credit_note_id', as: 'creditNote' });

export {
  CreditNote,
  CreditNoteLine,
  CreditNoteTaxSnapshot,
  CreditNoteApplication,
  CreditNoteApprovalConfig,
  CreditNoteNumberSequence,
  CreditNoteActivity,
  OutboxEvent,
  ProcessedEvent
};
