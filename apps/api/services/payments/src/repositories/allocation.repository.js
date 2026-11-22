import { PaymentAllocation } from '../models/PaymentAllocation.js';
import { ALLOCATION_STATUSES } from '../constants/payment.constants.js';

export class AllocationRepository {
  async create(data, options = {}) {
    return PaymentAllocation.create(data, options);
  }

  async findById(id, organizationId, options = {}) {
    return PaymentAllocation.findOne({
      where: { id, organization_id: organizationId },
      ...options
    });
  }

  async findByPaymentId(paymentId, organizationId, options = {}) {
    return PaymentAllocation.findAll({
      where: { payment_id: paymentId, organization_id: organizationId },
      order: [['created_at', 'ASC']],
      ...options
    });
  }

  async findByInvoiceId(invoiceId, organizationId, options = {}) {
    return PaymentAllocation.findAll({
      where: { invoice_id: invoiceId, organization_id: organizationId },
      order: [['created_at', 'ASC']],
      ...options
    });
  }

  async getActiveAllocationsByPaymentId(paymentId, organizationId, options = {}) {
    return PaymentAllocation.findAll({
      where: {
        payment_id: paymentId,
        organization_id: organizationId,
        allocation_status: ALLOCATION_STATUSES.ACTIVE
      },
      ...options
    });
  }
}

export const allocationRepository = new AllocationRepository();
