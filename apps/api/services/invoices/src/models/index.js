import { Invoice } from './Invoice.js';
import { InvoiceLine } from './InvoiceLine.js';
import { InvoiceNumberSequence } from './InvoiceNumberSequence.js';
import { InvoiceStatusHistory } from './InvoiceStatusHistory.js';
import { InvoiceTaxSnapshot } from './InvoiceTaxSnapshot.js';
import { InvoiceActivity } from './InvoiceActivity.js';
import { OutboxEvent } from './OutboxEvent.js';
import { ProcessedEvent } from './ProcessedEvent.js';

Invoice.hasMany(InvoiceLine, {
  foreignKey: 'invoice_id',
  as: 'lines',
  onDelete: 'CASCADE'
});
InvoiceLine.belongsTo(Invoice, {
  foreignKey: 'invoice_id',
  as: 'invoice'
});

Invoice.hasMany(InvoiceStatusHistory, {
  foreignKey: 'invoice_id',
  as: 'statusHistory',
  onDelete: 'CASCADE'
});
InvoiceStatusHistory.belongsTo(Invoice, {
  foreignKey: 'invoice_id',
  as: 'invoice'
});

Invoice.hasMany(InvoiceTaxSnapshot, {
  foreignKey: 'invoice_id',
  as: 'taxSnapshots',
  onDelete: 'CASCADE'
});
InvoiceTaxSnapshot.belongsTo(Invoice, {
  foreignKey: 'invoice_id',
  as: 'invoice'
});

Invoice.hasMany(InvoiceActivity, {
  foreignKey: 'invoice_id',
  as: 'activities',
  onDelete: 'CASCADE'
});
InvoiceActivity.belongsTo(Invoice, {
  foreignKey: 'invoice_id',
  as: 'invoice'
});

export {
  Invoice,
  InvoiceLine,
  InvoiceNumberSequence,
  InvoiceStatusHistory,
  InvoiceTaxSnapshot,
  InvoiceActivity,
  OutboxEvent,
  ProcessedEvent
};
