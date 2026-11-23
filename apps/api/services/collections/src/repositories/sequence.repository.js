import { CollectionSequence } from '../models/CollectionSequence.js';
import { sequelize } from '../config/database.js';

export class SequenceRepository {
  static async getNextReference(organizationId, sequenceType, options = {}) {
    const isPostgres = sequelize.getDialect() === 'postgres';
    const now = new Date();
    const periodPrefix = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;

    const execute = async (tx) => {
      if (isPostgres) {
        await sequelize.query(
          'SELECT pg_advisory_xact_lock(hashtext(:lockKey))',
          {
            replacements: { lockKey: `col_seq_${organizationId}_${sequenceType}_${periodPrefix}` },
            transaction: tx
          }
        );
      }

      let seq = await CollectionSequence.findOne({
        where: {
          organization_id: organizationId,
          sequence_type: sequenceType,
          period_prefix: periodPrefix
        },
        transaction: tx,
        lock: tx && isPostgres ? tx.LOCK.UPDATE : undefined
      });

      if (!seq) {
        try {
          seq = await CollectionSequence.create(
            {
              organization_id: organizationId,
              sequence_type: sequenceType,
              period_prefix: periodPrefix,
              current_number: 1
            },
            { transaction: tx }
          );
        } catch (_err) {
          // If race condition occurred on concurrent creation, re-fetch
          seq = await CollectionSequence.findOne({
            where: {
              organization_id: organizationId,
              sequence_type: sequenceType,
              period_prefix: periodPrefix
            },
            transaction: tx
          });
          if (seq) {
            seq.current_number += 1;
            await seq.save({ transaction: tx });
          }
        }
      } else {
        seq.current_number += 1;
        await seq.save({ transaction: tx });
      }

      const prefixMap = {
        case: 'CAS',
        dispute: 'DIS'
      };
      const code = prefixMap[sequenceType] || sequenceType.toUpperCase().slice(0, 3);
      const padded = String(seq.current_number).padStart(5, '0');
      return `${code}-${periodPrefix}-${padded}`;
    };

    if (options.transaction) {
      return execute(options.transaction);
    }
    return sequelize.transaction(execute);
  }
}
