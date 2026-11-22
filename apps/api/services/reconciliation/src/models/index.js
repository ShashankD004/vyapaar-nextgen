import { BankAccount } from './BankAccount.js';
import { BankStatement } from './BankStatement.js';
import { BankTransaction } from './BankTransaction.js';
import { ReconciliationSession } from './ReconciliationSession.js';
import { ReconciliationMatch } from './ReconciliationMatch.js';
import { ReconciliationException } from './ReconciliationException.js';
import { ReconciliationActivity } from './ReconciliationActivity.js';
import { ReconciliationSequence } from './ReconciliationSequence.js';
import { OutboxEvent } from './OutboxEvent.js';
import { ProcessedEvent } from './ProcessedEvent.js';

// Associations
BankAccount.hasMany(BankStatement, { foreignKey: 'bank_account_id', as: 'statements' });
BankStatement.belongsTo(BankAccount, { foreignKey: 'bank_account_id', as: 'bankAccount' });

BankStatement.hasMany(BankTransaction, { foreignKey: 'statement_id', as: 'transactions' });
BankTransaction.belongsTo(BankStatement, { foreignKey: 'statement_id', as: 'statement' });

BankAccount.hasMany(BankTransaction, { foreignKey: 'bank_account_id', as: 'transactions' });
BankTransaction.belongsTo(BankAccount, { foreignKey: 'bank_account_id', as: 'bankAccount' });

BankTransaction.hasMany(ReconciliationMatch, { foreignKey: 'bank_transaction_id', as: 'matches' });
ReconciliationMatch.belongsTo(BankTransaction, { foreignKey: 'bank_transaction_id', as: 'transaction' });

ReconciliationSession.hasMany(ReconciliationMatch, { foreignKey: 'reconciliation_session_id', as: 'matches' });
ReconciliationMatch.belongsTo(ReconciliationSession, { foreignKey: 'reconciliation_session_id', as: 'session' });

BankTransaction.hasMany(ReconciliationException, { foreignKey: 'bank_transaction_id', as: 'exceptions' });
ReconciliationException.belongsTo(BankTransaction, { foreignKey: 'bank_transaction_id', as: 'transaction' });

ReconciliationSession.hasMany(ReconciliationException, { foreignKey: 'reconciliation_session_id', as: 'exceptions' });
ReconciliationException.belongsTo(ReconciliationSession, { foreignKey: 'reconciliation_session_id', as: 'session' });

export {
  BankAccount,
  BankStatement,
  BankTransaction,
  ReconciliationSession,
  ReconciliationMatch,
  ReconciliationException,
  ReconciliationActivity,
  ReconciliationSequence,
  OutboxEvent,
  ProcessedEvent
};
