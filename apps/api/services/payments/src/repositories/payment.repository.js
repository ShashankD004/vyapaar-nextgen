import { Op, QueryTypes } from 'sequelize';
import { sequelize } from '../config/database.js';
import { Payment } from '../models/Payment.js';
import { PaymentAllocation } from '../models/PaymentAllocation.js';
import { PaymentReversal } from '../models/PaymentReversal.js';
import { PaymentRefund } from '../models/PaymentRefund.js';
import { PaymentActivity } from '../models/PaymentActivity.js';
import { PAYMENT_STATUSES } from '../constants/payment.constants.js';
import { addDecimal, subDecimal, compareDecimal, formatMoney } from '@vyapaar/shared';

export class PaymentRepository {
  async resolveCustomerNamesMap(organizationId, customerIds = []) {
    const uniqueIds = [...new Set(customerIds.filter(Boolean))];
    if (!organizationId || uniqueIds.length === 0) {
      return new Map();
    }

    try {
      const rows = await sequelize.query(
        'SELECT id, customer_name, display_name FROM customers WHERE organization_id = :organizationId AND id IN (:customerIds)',
        {
          replacements: { organizationId, customerIds: uniqueIds },
          type: QueryTypes.SELECT
        }
      );
      const map = new Map();
      for (const row of rows) {
        const canonical = row.customer_name || row.display_name;
        if (canonical) {
          map.set(row.id, canonical);
        }
      }
      return map;
    } catch {
      // Unit tests run against SQLite without the customers table
      return new Map();
    }
  }

  async searchCustomerIdsByName(organizationId, search) {
    if (!organizationId || !search) {
      return [];
    }
    try {
      const rows = await sequelize.query(
        'SELECT id FROM customers WHERE organization_id = :organizationId AND (customer_name LIKE :term OR display_name LIKE :term)',
        {
          replacements: { organizationId, term: `%${search}%` },
          type: QueryTypes.SELECT
        }
      );
      return rows.map((r) => r.id).filter(Boolean);
    } catch {
      return [];
    }
  }

  async attachCanonicalCustomerNames(organizationId, payments) {
    const list = Array.isArray(payments) ? payments : payments ? [payments] : [];
    if (list.length === 0) return payments;

    const customerNamesMap = await this.resolveCustomerNamesMap(
      organizationId,
      list.map((p) => p.customer_id)
    );

    for (const p of list) {
      const canonical = customerNamesMap.get(p.customer_id) || p.customer_name_snapshot;
      if (typeof p.setDataValue === 'function') {
        p.setDataValue('customer_name', canonical);
      }
      p.customer_name = canonical;
    }

    return payments;
  }

  async create(data, options = {}) {
    return Payment.create(data, options);
  }

  async findById(id, organizationId, options = {}) {
    const payment = await Payment.findOne({
      where: { id, organization_id: organizationId },
      include: [
        { model: PaymentAllocation, as: 'allocations' },
        { model: PaymentReversal, as: 'reversals' },
        { model: PaymentRefund, as: 'refunds' },
        { model: PaymentActivity, as: 'activities' }
      ],
      ...options
    });
    if (payment) {
      await this.attachCanonicalCustomerNames(organizationId, payment);
    }
    return payment;
  }

  async findByReference(paymentReference, organizationId, options = {}) {
    const payment = await Payment.findOne({
      where: { payment_reference: paymentReference, organization_id: organizationId },
      include: [
        { model: PaymentAllocation, as: 'allocations' },
        { model: PaymentReversal, as: 'reversals' },
        { model: PaymentRefund, as: 'refunds' }
      ],
      ...options
    });
    if (payment) {
      await this.attachCanonicalCustomerNames(organizationId, payment);
    }
    return payment;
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
      const matchingCustomerIds = await this.searchCustomerIdsByName(organizationId, search);
      where[Op.or] = [
        { payment_reference: { [Op.like]: `%${search}%` } },
        { customer_name_snapshot: { [Op.like]: `%${search}%` } },
        { external_reference: { [Op.like]: `%${search}%` } },
        { bank_reference: { [Op.like]: `%${search}%` } },
        ...(matchingCustomerIds.length > 0 ? [{ customer_id: { [Op.in]: matchingCustomerIds } }] : [])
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

    await this.attachCanonicalCustomerNames(organizationId, rows);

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
      const matchingCustomerIds = await this.searchCustomerIdsByName(organizationId, search);
      where[Op.or] = [
        { payment_reference: { [Op.like]: `%${search}%` } },
        { customer_name_snapshot: { [Op.like]: `%${search}%` } },
        ...(matchingCustomerIds.length > 0 ? [{ customer_id: { [Op.in]: matchingCustomerIds } }] : [])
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

    await this.attachCanonicalCustomerNames(organizationId, rows);

    const unallocatedPayments = rows
      .map((p) => {
        const remaining = subDecimal(p.amount, p.allocated_amount);
        return {
          ...p.toJSON(),
          customer_name: p.customer_name || p.customer_name_snapshot,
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
