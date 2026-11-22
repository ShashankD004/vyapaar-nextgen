import { PaymentReferenceSequence } from '../models/PaymentReferenceSequence.js';

export class PaymentReferenceRepository {
  /**
   * Generates a sequential, gap-free payment reference string per organization (e.g. PAY-000001).
   */
  async nextSequence(organizationId, prefix = 'PAY', transaction = null) {
    let seqRecord = await PaymentReferenceSequence.findOne({
      where: { organization_id: organizationId, prefix },
      lock: transaction ? transaction.LOCK.UPDATE : false,
      transaction
    });

    if (!seqRecord) {
      seqRecord = await PaymentReferenceSequence.create(
        {
          organization_id: organizationId,
          prefix,
          last_sequence: 1
        },
        { transaction }
      );
      const padded = String(1).padStart(6, '0');
      return `${prefix}-${padded}`;
    }

    const nextVal = seqRecord.last_sequence + 1;
    await seqRecord.update({ last_sequence: nextVal }, { transaction });
    const padded = String(nextVal).padStart(6, '0');
    return `${prefix}-${padded}`;
  }
}

export const paymentReferenceRepository = new PaymentReferenceRepository();
