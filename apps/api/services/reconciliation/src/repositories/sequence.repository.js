import { ReconciliationSequence } from '../models/index.js';
import { sequelize } from '../config/database.js';

export class SequenceRepository {
  static async nextSequence(organizationId, prefix = 'REC', transaction = null) {
    const isPostgres = sequelize.getDialect() === 'postgres';

    if (transaction && isPostgres) {
      await sequelize.query(
        'SELECT pg_advisory_xact_lock(hashtext(:lockKey))',
        {
          replacements: { lockKey: `rec_seq_${organizationId}_${prefix}` },
          transaction
        }
      );
    }

    let record = await ReconciliationSequence.findOne({
      where: { organization_id: organizationId, prefix },
      transaction,
      lock: transaction && isPostgres ? transaction.LOCK.UPDATE : undefined
    });

    if (!record) {
      record = await ReconciliationSequence.create(
        {
          organization_id: organizationId,
          prefix,
          next_val: 1
        },
        { transaction }
      );
    }

    const currentVal = record.next_val;
    record.next_val = currentVal + 1;
    await record.save({ transaction });

    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const seqStr = String(currentVal).padStart(5, '0');

    return `${prefix}-${yyyy}${mm}-${seqStr}`;
  }
}
