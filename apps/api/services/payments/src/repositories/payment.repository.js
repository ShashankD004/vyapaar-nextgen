import { Op } from 'sequelize';
import { Payment } from '../models/Payment.js';
import { PaymentAllocation } from '../models/PaymentAllocation.js';
import { PaymentReversal } from '../models/PaymentReversal.js';
import { PaymentRefund } from '../models/PaymentRefund.js';
import { PaymentActivity } from '../models/PaymentActivity.js';
import { PAYMENT_STATUSES } from '../constants/payment.constants.js';
import { addDecimal, subDecimal, compareDecimal, formatMoney } from '@vyapaar/shared';

export class PaymentRepository {
  async create(data, options = {}) {
    return Payment.create(data, options);
  }

  async findById(id, organizationId, options = {}) {
    return Payment.findOne({
      where: { id, organization_id: organizationId },
      include: [
        { model: PaymentAllocation, as: 'allocations' },
        { model: PaymentReversal, as: 'reversals' },
        { model: PaymentRefund, as: 'refunds' },
        { model: PaymentActivity, as: 'activities' }
      ],
      ...options
    });
  }

  async findByReference(paymentReference, organizationId, options = {}) {
    return Payment.findOne({
      where: { payment_reference: paymentReference, organization_id: organizationId },
      include: [
        { model: PaymentAllocation, as: 'allocations' },
        { model: PaymentReversal, as: 'reversals' },
        { model: PaymentRefund, as: 'refunds' }
      ],
      ...options
    });
  }

  async findByIdempotencyKey(idempotencyKey, organizationId, options = {}) {
    if (!idempotencyKey) return null;
    return Payment.findOne({
      where: { idempotency_key: idempotencyKey, organization_id: organizationId },
      include: [{ model: PaymentAllocation, as: 'allocations' }],
      ...options
    });
  }

  async findAll(organizationId, filters = {}, pagination = {}) {
    const {
      search,
      customerId,
      paymentMethod,
      paymentStatus,
      startDate,
      endDate
    } = filters;

    const where = { organization_id: organizationId };

    if (customerId) {
      where.customer_id = customerId;
    }
    if (paymentMethod) {
      where.payment_method = paymentMethod;
    }
    if (paymentStatus) {
      where.payment_status = paymentStatus;
    }
    if (startDate && endDate) {
      where.payment_date = { [Op.between]: [startDate, endDate] };
    } else if (startDate) {
      where.payment_date = { [Op.gte]: startDate };
    } else if (endDate) {
      where.payment_date = { [Op.lte]: endDate };
    }

    if (search) {
      where[Op.or] = [
        { payment_reference: { [Op.like]: `%${search}%` } },
        { customer_name_snapshot: { [Op.like]: `%${search}%` } },
        { external_reference: { [Op.like]: `%${search}%` } },
        { bank_reference: { [Op.like]: `%${search}%` } }
      ];
    }

    const limit = Math.max(1, Math.min(100, parseInt(pagination.limit || '20', 10)));
    const page = Math.max(1, parseInt(pagination.page || '1', 10));
    const offset = (page - 1) * limit;

    const { count, rows } = await Payment.findAndCountAll({
      where,
      limit,
      offset,
      order: [['created_at', 'DESC']],
      include: [{ model: PaymentAllocation, as: 'allocations' }]
    });

    return {
      payments: rows,
      total: count,
      page,
      limit,
      totalPages: Math.ceil(count / limit)
    };
  }

  async findUnallocated(organizationId, filters = {}, pagination = {}) {
    const { customerId, search } = filters;
    const where = {
      organization_id: organizationId,
      payment_status: {
        [Op.in]: [PAYMENT_STATUSES.UNALLOCATED, PAYMENT_STATUSES.PARTIALLY_ALLOCATED]
      }
    };

    if (customerId) {
      where.customer_id = customerId;
    }
    if (search) {
      where[Op.or] = [
        { payment_reference: { [Op.like]: `%${search}%` } },
        { customer_name_snapshot: { [Op.like]: `%${search}%` } }
      ];
    }

    const limit = Math.max(1, Math.min(100, parseInt(pagination.limit || '50', 10)));
    const page = Math.max(1, parseInt(pagination.page || '1', 10));
    const offset = (page - 1) * limit;

    const { count, rows } = await Payment.findAndCountAll({
      where,
      limit,
      offset,
      order: [['payment_date', 'ASC']]
    });

    const unallocatedPayments = rows
      .map((p) => {
        const remaining = subDecimal(p.amount, p.allocated_amount);
        return {
          ...p.toJSON(),
          unallocated_amount: remaining
        };
      })
      .filter((p) => compareDecimal(p.unallocated_amount, '0') > 0);

    return {
      payments: unallocatedPayments,
      total: count,
      page,
      limit,
      totalPages: Math.ceil(count / limit)
    };
  }

  async getDashboardStats(organizationId) {
    const allPayments = await Payment.findAll({
      where: { organization_id: organizationId },
      attributes: ['amount', 'allocated_amount', 'payment_status', 'payment_method']
    });

    let totalRecorded = '0.00';
    let totalAllocated = '0.00';
    let totalUnallocated = '0.00';
    const statusCounts = {};
    const methodBreakdown = {};

    for (const p of allPayments) {
      if (p.payment_status !== PAYMENT_STATUSES.REVERSED) {
        totalRecorded = addDecimal(totalRecorded, p.amount);
        totalAllocated = addDecimal(totalAllocated, p.allocated_amount);
        const unallocated = subDecimal(p.amount, p.allocated_amount);
        if (compareDecimal(unallocated, '0') > 0) {
          totalUnallocated = addDecimal(totalUnallocated, unallocated);
        }
      }

      statusCounts[p.payment_status] = (statusCounts[p.payment_status] || 0) + 1;
      methodBreakdown[p.payment_method] = (methodBreakdown[p.payment_method] || 0) + 1;
    }

    return {
      totalRecordedAmount: formatMoney(totalRecorded),
      totalAllocatedAmount: formatMoney(totalAllocated),
      totalUnallocatedAmount: formatMoney(totalUnallocated),
      paymentCount: allPayments.length,
      statusCounts,
      methodBreakdown
    };
  }

  async findByCustomerId(customerId, organizationId, pagination = {}) {
    return this.findAll(organizationId, { customerId }, pagination);
  }
}

export const paymentRepository = new PaymentRepository();
