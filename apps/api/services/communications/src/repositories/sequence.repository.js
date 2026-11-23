import { CommunicationSequence } from '../models/CommunicationSequence.js';

export class SequenceRepository {
  /**
   * Concurrency-safe atomic reference generator: COM-YYYYMM-XXXXX
   */
  static async getNextReference(organizationId, options = {}) {
    const { transaction: explicitTx } = options;
    const now = new Date();
    const periodPrefix = `${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
    const sequenceType = 'COMMUNICATION';

    const execute = async (tx) => {
      let seq = await CommunicationSequence.findOne({
        where: {
          organization_id: organizationId,
          sequence_type: sequenceType,
          period_prefix: periodPrefix
        },
        transaction: tx,
        lock: tx.LOCK ? tx.LOCK.UPDATE : undefined
      });

      if (!seq) {
        try {
          seq = await CommunicationSequence.create(
            {
              organization_id: organizationId,
              sequence_type: sequenceType,
              period_prefix: periodPrefix,
              current_number: 1
            },
            { transaction: tx }
          );
        } catch (_err) {
          // In case of concurrent race on creation, re-fetch
          seq = await CommunicationSequence.findOne({
            where: {
              organization_id: organizationId,
              sequence_type: sequenceType,
              period_prefix: periodPrefix
            },
            transaction: tx
          });
          await seq.increment('current_number', { by: 1, transaction: tx });
          await seq.reload({ transaction: tx });
        }
      } else {
        await seq.increment('current_number', { by: 1, transaction: tx });
        await seq.reload({ transaction: tx });
      }

      const seqNumber = String(seq.current_number).padStart(5, '0');
      return `COM-${periodPrefix}-${seqNumber}`;
    };

    if (explicitTx) {
      return execute(explicitTx);
    }

    return CommunicationSequence.sequelize.transaction(execute);
  }
}
