import { Op } from 'sequelize';
import {
  Customer,
  CustomerContact,
  CustomerAddress,
  CustomerTag,
  CustomerNote,
  CustomerActivity
} from '../models/index.js';

export class CustomerRepository {
  async create(data, options = {}) {
    return Customer.create(data, options);
  }

  async findById(id, options = {}) {
    return Customer.findByPk(id, {
      include: options.includeRelations
        ? [
            { model: CustomerContact, as: 'contacts' },
            { model: CustomerAddress, as: 'addresses' },
            { model: CustomerTag, as: 'tags' }
          ]
        : undefined,
      transaction: options.transaction
    });
  }

  async findByOrg(organizationId, id, options = {}) {
    return Customer.findOne({
      where: {
        id,
        organization_id: organizationId
      },
      include: options.includeRelations
        ? [
            { model: CustomerContact, as: 'contacts' },
            { model: CustomerAddress, as: 'addresses' },
            { model: CustomerTag, as: 'tags' },
            { model: CustomerNote, as: 'notesList' },
            { model: CustomerActivity, as: 'activities', limit: 20, order: [['created_at', 'DESC']] }
          ]
        : undefined,
      transaction: options.transaction
    });
  }

  async findByCode(organizationId, customerCode, options = {}) {
    return Customer.findOne({
      where: {
        organization_id: organizationId,
        customer_code: customerCode
      },
      transaction: options.transaction
    });
  }

  async list(
    organizationId,
    {
      search,
      status,
      customerType,
      category,
      industry,
      hasGstin,
      tagId,
      createdFrom,
      createdTo,
      sortBy = 'created_at',
      sortOrder = 'DESC',
      limit = 50,
      offset = 0
    } = {},
    options = {}
  ) {
    const where = { organization_id: organizationId };

    if (status) {
      where.status = status;
    }

    if (customerType) {
      where.customer_type = customerType;
    }

    if (category) {
      where.category = category;
    }

    if (industry) {
      where.industry = industry;
    }

    if (typeof hasGstin === 'boolean') {
      where.gstin = hasGstin ? { [Op.ne]: null } : null;
    }

    if (createdFrom || createdTo) {
      where.created_at = {};
      if (createdFrom) {
        where.created_at[Op.gte] = new Date(createdFrom);
      }
      if (createdTo) {
        where.created_at[Op.lte] = new Date(createdTo);
      }
    }

    if (search && search.trim()) {
      const term = `%${search.trim()}%`;
      where[Op.or] = [
        { customer_name: { [Op.like]: term } },
        { customer_code: { [Op.like]: term } },
        { email: { [Op.like]: term } },
        { phone: { [Op.like]: term } },
        { alternate_phone: { [Op.like]: term } },
        { area: { [Op.like]: term } },
        { city: { [Op.like]: term } }
      ];
    }

    // Whitelist allowed sorting columns
    const allowedSortFields = {
      customerName: 'customer_name',
      customer_name: 'customer_name',
      customerCode: 'customer_code',
      customer_code: 'customer_code',
      createdAt: 'created_at',
      created_at: 'created_at',
      status: 'status',
      creditLimit: 'credit_limit',
      credit_limit: 'credit_limit'
    };

    const sortColumn = allowedSortFields[sortBy] || 'created_at';
    const sortDirection = sortOrder.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    const tagIds =
      typeof tagId === 'string' && tagId.includes(',')
        ? tagId.split(',').map((t) => t.trim()).filter(Boolean)
        : tagId
          ? [tagId]
          : [];

    const include = [
      {
        model: CustomerContact,
        as: 'contacts',
        where: { is_primary: true },
        required: false
      },
      {
        model: CustomerTag,
        as: 'tags',
        through: { attributes: [] },
        required: tagIds.length > 0,
        where: tagIds.length > 0 ? { id: { [Op.in]: tagIds } } : undefined
      }
    ];

    const { count, rows } = await Customer.findAndCountAll({
      where,
      include,
      order: [[sortColumn, sortDirection]],
      limit,
      offset,
      distinct: true,
      transaction: options.transaction
    });

    return { total: count, customers: rows };
  }

  async count(organizationId, whereClause = {}, options = {}) {
    return Customer.count({
      where: {
        organization_id: organizationId,
        ...whereClause
      },
      transaction: options.transaction
    });
  }

  async update(customer, data, options = {}) {
    return customer.update(data, options);
  }

  async findDuplicates(organizationId, { gstin, email, phone, pan, customerName }, options = {}) {
    const conditions = [];

    if (gstin && gstin.trim()) {
      conditions.push({ gstin: gstin.trim().toUpperCase() });
    }

    if (pan && pan.trim()) {
      conditions.push({ pan: pan.trim().toUpperCase() });
    }

    if (email && email.trim()) {
      conditions.push({ email: email.trim().toLowerCase() });
    }

    if (phone && phone.trim()) {
      const digits = phone.replace(/[^0-9]/g, '');
      const tailDigits = digits.length >= 7 ? digits.slice(-10) : digits;
      conditions.push({ phone: phone.trim() });
      if (tailDigits) {
        conditions.push({ phone: { [Op.like]: `%${tailDigits}%` } });
      }
    }

    if (customerName && customerName.trim()) {
      const cleanName = customerName.trim();
      conditions.push({
        customer_name: {
          [Op.like]: `%${cleanName}%`
        }
      });
    }

    if (conditions.length === 0) {
      return [];
    }

    return Customer.findAll({
      where: {
        organization_id: organizationId,
        [Op.or]: conditions
      },
      limit: 20,
      transaction: options.transaction
    });
  }
}

export const customerRepository = new CustomerRepository();
