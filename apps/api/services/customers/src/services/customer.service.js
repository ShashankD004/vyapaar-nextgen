import { sequelize } from '../config/database.js';
import { getRedisClient, isRedisAvailable } from '../config/redis.js';
import { customerRepository } from '../repositories/customer.repository.js';
import { contactRepository } from '../repositories/contact.repository.js';
import { addressRepository } from '../repositories/address.repository.js';
import { tagRepository } from '../repositories/tag.repository.js';
import { noteRepository } from '../repositories/note.repository.js';
import { activityRepository } from '../repositories/activity.repository.js';
import { customerCodeService } from './customer-code.service.js';
import { duplicateDetectionService } from './duplicate-detection.service.js';
import { customerPublisher } from '../events/customer.publisher.js';
import { CUSTOMER_EVENT_TYPES } from '../events/customer.events.js';
import { ACTIVITY_TYPES, CUSTOMER_STATUS } from '../constants/customer.constants.js';
import {
  validateCreateCustomer,
  validateUpdateCustomer,
  validateCreditTerms,
  validateCheckDuplicates,
  validateBulkCustomers,
  validateListCustomersQuery
} from '../validators/customer.validator.js';
import {
  validateCreateContact,
  validateUpdateContact
} from '../validators/contact.validator.js';
import {
  validateCreateAddress,
  validateUpdateAddress
} from '../validators/address.validator.js';
import {
  validateCreateTag,
  validateUpdateTag,
  validateAssignTags
} from '../validators/tag.validator.js';
import { validateCreateNote } from '../validators/note.validator.js';
import {
  NotFoundError,
  ConflictError,
  BadRequestError,
  ForbiddenError,
  uuidSchema
} from '@vyapaar/shared';

// In-memory bulk idempotency fallback cache and per-customer primary contact serialization
const bulkIdempotencyStore = new Map();
const customerLocks = new Map();

async function withCustomerLock(customerId, fn) {
  const prev = customerLocks.get(customerId) || Promise.resolve();
  let release;
  const next = new Promise((resolve) => {
    release = resolve;
  });
  const chained = prev.then(() => next);
  customerLocks.set(customerId, chained);

  await prev;
  try {
    return await fn();
  } finally {
    release();
    if (customerLocks.get(customerId) === chained) {
      customerLocks.delete(customerId);
    }
  }
}

function assertUuid(value, label = 'Identifier') {
  const res = uuidSchema.safeParse(value);
  if (!res.success) {
    throw new BadRequestError(`Invalid ${label} format`);
  }
}

function formatMoney(val) {
  if (val === undefined || val === null || val === '') return '0.00';
  return Number(val).toFixed(2);
}

export class CustomerService {
  /**
   * Ensures customer exists in organization and is not archived before mutation.
   */
  async _requireMutableCustomer(organizationId, customerId, transaction) {
    assertUuid(customerId, 'customer ID');
    const customer = await customerRepository.findByOrg(organizationId, customerId, { transaction });
    if (!customer) {
      throw new NotFoundError('Customer not found in this organization');
    }
    if (customer.status === CUSTOMER_STATUS.ARCHIVED) {
      throw new BadRequestError('Operation rejected: customer is archived. Restore the customer first.');
    }
    return customer;
  }

  /**
   * Creates a new customer within the validated organization context.
   */
  async createCustomer(organizationId, actorUser, payload, correlationId, options = {}) {
    const validated = validateCreateCustomer(payload);

    // Manual customer code supply requires elevated permission (customers.update / roles.manage / admin / owner)
    if (validated.customerCode && validated.customerCode.trim() !== '') {
      const hasOverride =
        options.canOverrideCode === true ||
        actorUser?.role === 'admin' ||
        actorUser?.role === 'owner' ||
        (Array.isArray(actorUser?.permissions) &&
          (actorUser.permissions.includes('customers.update') ||
            actorUser.permissions.includes('roles.manage') ||
            actorUser.permissions.includes('customers.code.override')));

      if (options.canOverrideCode === false || (Array.isArray(actorUser?.permissions) && !hasOverride)) {
        throw new ForbiddenError('Insufficient permission to manually assign customer code');
      }
    }

    return sequelize.transaction(async (t) => {
      let customerCode = validated.customerCode;
      if (!customerCode || customerCode.trim() === '') {
        customerCode = await customerCodeService.generateCode(organizationId, 'CUS-', { transaction: t });
      } else {
        customerCode = customerCode.trim();
        const existing = await customerRepository.findByCode(organizationId, customerCode, { transaction: t });
        if (existing) {
          throw new ConflictError(`Customer code '${customerCode}' already exists in this organization`);
        }
      }

      const customer = await customerRepository.create(
        {
          organization_id: organizationId,
          customer_code: customerCode,
          customer_name: validated.customerName,
          customer_type: validated.customerType,
          display_name: validated.displayName || validated.customerName,
          email: validated.email || null,
          phone: validated.phone || null,
          alternate_phone: validated.alternatePhone || null,
          website: validated.website || null,
          gstin: validated.gstin || null,
          pan: validated.pan || null,
          industry: validated.industry || null,
          category: validated.category || null,
          currency: validated.currency || 'INR',
          credit_limit: formatMoney(validated.creditLimit),
          payment_terms_days: validated.paymentTermsDays || 0,
          credit_status: validated.creditStatus || 'good',
          credit_notes: validated.creditNotes || null,
          status: CUSTOMER_STATUS.ACTIVE,
          notes: validated.notes || null,
          address_line_1: validated.addressLine1 || validated.billingAddress?.addressLine1 || null,
          address_line_2: validated.addressLine2 || validated.billingAddress?.addressLine2 || null,
          area: validated.area || null,
          city: validated.city || validated.billingAddress?.city || null,
          state: validated.state || validated.billingAddress?.state || null,
          postal_code: validated.postalCode || validated.billingAddress?.postalCode || null,
          country: validated.country || validated.billingAddress?.country || 'IN',
          date_of_birth: validated.dateOfBirth || null,
          created_by: actorUser?.id || null,
          updated_by: actorUser?.id || null
        },
        { transaction: t }
      );

      // Embedded contacts (enforcing at most one active primary contact)
      if (Array.isArray(validated.contacts) && validated.contacts.length > 0) {
        let primaryAssigned = false;
        for (let i = 0; i < validated.contacts.length; i++) {
          const parsedContact = validateCreateContact(validated.contacts[i]);
          const wantsPrimary = parsedContact.isPrimary || (i === 0 && !validated.contacts.some((x) => x.isPrimary || x.is_primary));
          const isPrimary = wantsPrimary && !primaryAssigned;
          if (isPrimary) primaryAssigned = true;

          await contactRepository.create(
            {
              organization_id: organizationId,
              customer_id: customer.id,
              contact_name: parsedContact.contactName,
              designation: parsedContact.designation || null,
              email: parsedContact.email || null,
              phone: parsedContact.phone || null,
              alternate_phone: parsedContact.alternatePhone || null,
              is_primary: isPrimary,
              department: parsedContact.department || null,
              status: parsedContact.status || 'active'
            },
            { transaction: t }
          );
        }
      }

      // Embedded addresses array + optional billingAddress / shippingAddress shortcuts
      const addressInputs = [];
      if (Array.isArray(validated.addresses)) {
        addressInputs.push(...validated.addresses);
      }
      if (validated.billingAddress) {
        addressInputs.push({ ...validated.billingAddress, addressType: 'billing', isDefault: true });
      }
      if (validated.shippingAddress) {
        addressInputs.push({ ...validated.shippingAddress, addressType: 'shipping', isDefault: true });
      }

      const defaultByType = new Set();
      for (const rawAddr of addressInputs) {
        const parsedAddr = validateCreateAddress(rawAddr);
        const isDefault = parsedAddr.isDefault && !defaultByType.has(parsedAddr.addressType);
        if (isDefault) defaultByType.add(parsedAddr.addressType);

        await addressRepository.create(
          {
            organization_id: organizationId,
            customer_id: customer.id,
            address_type: parsedAddr.addressType,
            address_line_1: parsedAddr.addressLine1,
            address_line_2: parsedAddr.addressLine2 || null,
            city: parsedAddr.city,
            state: parsedAddr.state || null,
            postal_code: parsedAddr.postalCode || null,
            country: parsedAddr.country || 'IN',
            is_default: isDefault
          },
          { transaction: t }
        );
      }

      // Activity timeline record
      await activityRepository.create(
        {
          organization_id: organizationId,
          customer_id: customer.id,
          actor_id: actorUser?.id || null,
          activity_type: ACTIVITY_TYPES.CUSTOMER_CREATED,
          description: `Customer account '${customer.customer_name}' (${customer.customer_code}) created`,
          metadata: {
            customerCode: customer.customer_code,
            customerName: customer.customer_name,
            customerType: customer.customer_type
          },
          correlation_id: correlationId
        },
        { transaction: t }
      );

      // Transactional Outbox Event
      await customerPublisher.publish({
        type: CUSTOMER_EVENT_TYPES.CUSTOMER_CREATED,
        aggregateType: 'customer',
        aggregateId: customer.id,
        organizationId,
        actorId: actorUser?.id || null,
        data: {
          id: customer.id,
          organization_id: organizationId,
          customer_code: customer.customer_code,
          customer_name: customer.customer_name,
          customer_type: customer.customer_type,
          email: customer.email,
          phone: customer.phone,
          gstin: customer.gstin,
          created_by: actorUser?.id || null,
          created_at: customer.created_at
        },
        correlationId,
        transaction: t
      });

      return customerRepository.findByOrg(organizationId, customer.id, {
        includeRelations: true,
        transaction: t
      });
    });
  }

  /**
   * Retrieves paginated, sorted, and filtered customers list.
   */
  async listCustomers(organizationId, query = {}) {
    const validated = validateListCustomersQuery(query);
    const offset = (validated.page - 1) * validated.limit;

    const { total, customers } = await customerRepository.list(organizationId, {
      search: validated.search,
      status: validated.status,
      customerType: validated.customerType,
      category: validated.category,
      industry: validated.industry,
      hasGstin: validated.hasGstin !== undefined ? validated.hasGstin === 'true' : undefined,
      tagId: validated.tagId,
      createdFrom: validated.createdFrom,
      createdTo: validated.createdTo,
      sortBy: validated.sortBy,
      sortOrder: validated.sortOrder,
      limit: validated.limit,
      offset
    });

    const pagination = {
      page: validated.page,
      limit: validated.limit,
      total,
      totalPages: Math.ceil(total / validated.limit)
    };

    return {
      customers,
      pagination
    };
  }

  async getCustomer(organizationId, customerId) {
    assertUuid(customerId, 'customer ID');
    const customer = await customerRepository.findByOrg(organizationId, customerId, {
      includeRelations: true
    });

    if (!customer) {
      throw new NotFoundError('Customer not found in this organization');
    }

    return customer;
  }

  async getCustomerById(organizationId, customerId) {
    return this.getCustomer(organizationId, customerId);
  }

  /**
   * Updates customer profile while preserving existing customer_code and creation metadata.
   */
  async updateCustomer(organizationId, customerId, actorUser, payload, correlationId) {
    const validated = validateUpdateCustomer(payload);

    return sequelize.transaction(async (t) => {
      const customer = await this._requireMutableCustomer(organizationId, customerId, t);

      const updateData = {
        updated_by: actorUser?.id || null
      };

      if (validated.customerName !== undefined) updateData.customer_name = validated.customerName;
      if (validated.customerType !== undefined) updateData.customer_type = validated.customerType;
      if (validated.displayName !== undefined) updateData.display_name = validated.displayName;
      if (validated.email !== undefined) updateData.email = validated.email;
      if (validated.phone !== undefined) updateData.phone = validated.phone;
      if (validated.alternatePhone !== undefined) updateData.alternate_phone = validated.alternatePhone;
      if (validated.website !== undefined) updateData.website = validated.website;
      if (validated.gstin !== undefined) updateData.gstin = validated.gstin;
      if (validated.pan !== undefined) updateData.pan = validated.pan;
      if (validated.industry !== undefined) updateData.industry = validated.industry;
      if (validated.category !== undefined) updateData.category = validated.category;
      if (validated.currency !== undefined) updateData.currency = validated.currency;
      if (validated.creditLimit !== undefined) updateData.credit_limit = formatMoney(validated.creditLimit);
      if (validated.paymentTermsDays !== undefined) updateData.payment_terms_days = validated.paymentTermsDays;
      if (validated.creditStatus !== undefined) updateData.credit_status = validated.creditStatus;
      if (validated.creditNotes !== undefined) updateData.credit_notes = validated.creditNotes;
      if (validated.status !== undefined) updateData.status = validated.status;
      if (validated.notes !== undefined) updateData.notes = validated.notes;
      if (validated.addressLine1 !== undefined) updateData.address_line_1 = validated.addressLine1;
      if (validated.addressLine2 !== undefined) updateData.address_line_2 = validated.addressLine2;
      if (validated.area !== undefined) updateData.area = validated.area;
      if (validated.city !== undefined) updateData.city = validated.city;
      if (validated.state !== undefined) updateData.state = validated.state;
      if (validated.postalCode !== undefined) updateData.postal_code = validated.postalCode;
      if (validated.country !== undefined) updateData.country = validated.country;
      if (validated.dateOfBirth !== undefined) updateData.date_of_birth = validated.dateOfBirth;

      await customerRepository.update(customer, updateData, { transaction: t });

      await activityRepository.create(
        {
          organization_id: organizationId,
          customer_id: customerId,
          actor_id: actorUser?.id || null,
          activity_type: ACTIVITY_TYPES.CUSTOMER_UPDATED,
          description: `Customer details updated by ${actorUser?.email || 'user'}`,
          metadata: { updatedFields: Object.keys(updateData) },
          correlation_id: correlationId
        },
        { transaction: t }
      );

      await customerPublisher.publish({
        type: CUSTOMER_EVENT_TYPES.CUSTOMER_UPDATED,
        aggregateType: 'customer',
        aggregateId: customer.id,
        organizationId,
        actorId: actorUser?.id || null,
        data: {
          id: customer.id,
          organization_id: organizationId,
          customer_code: customer.customer_code,
          updated_fields: Object.keys(updateData),
          updated_by: actorUser?.id || null,
          updated_at: customer.updated_at
        },
        correlationId,
        transaction: t
      });

      return customerRepository.findByOrg(organizationId, customerId, {
        includeRelations: true,
        transaction: t
      });
    });
  }

  /**
   * Soft-archives customer (preserves historical data).
   */
  async archiveCustomer(organizationId, customerId, actorUser, correlationId, reason = null) {
    assertUuid(customerId, 'customer ID');
    return sequelize.transaction(async (t) => {
      const customer = await customerRepository.findByOrg(organizationId, customerId, {
        transaction: t
      });

      if (!customer) {
        throw new NotFoundError('Customer not found in this organization');
      }

      if (customer.status === CUSTOMER_STATUS.ARCHIVED) {
        throw new BadRequestError('Customer is already archived');
      }

      await customerRepository.update(
        customer,
        {
          status: CUSTOMER_STATUS.ARCHIVED,
          archived_at: new Date(),
          updated_by: actorUser?.id || null
        },
        { transaction: t }
      );

      await activityRepository.create(
        {
          organization_id: organizationId,
          customer_id: customerId,
          actor_id: actorUser?.id || null,
          activity_type: ACTIVITY_TYPES.CUSTOMER_ARCHIVED,
          description: `Customer '${customer.customer_name}' archived`,
          metadata: { archivedAt: new Date().toISOString(), ...(reason ? { reason } : {}) },
          correlation_id: correlationId
        },
        { transaction: t }
      );

      await customerPublisher.publish({
        type: CUSTOMER_EVENT_TYPES.CUSTOMER_ARCHIVED,
        aggregateType: 'customer',
        aggregateId: customer.id,
        organizationId,
        actorId: actorUser?.id || null,
        data: {
          id: customer.id,
          organization_id: organizationId,
          customer_code: customer.customer_code,
          archived_by: actorUser?.id || null,
          archived_at: customer.archived_at
        },
        correlationId,
        transaction: t
      });

      return customer;
    });
  }

  /**
   * Restores an archived customer to active status while preserving customer code.
   */
  async restoreCustomer(organizationId, customerId, actorUser, correlationId) {
    assertUuid(customerId, 'customer ID');
    return sequelize.transaction(async (t) => {
      const customer = await customerRepository.findByOrg(organizationId, customerId, {
        transaction: t
      });

      if (!customer) {
        throw new NotFoundError('Customer not found in this organization');
      }

      if (customer.status !== CUSTOMER_STATUS.ARCHIVED) {
        throw new BadRequestError('Customer is not in archived status');
      }

      await customerRepository.update(
        customer,
        {
          status: CUSTOMER_STATUS.ACTIVE,
          archived_at: null,
          updated_by: actorUser?.id || null
        },
        { transaction: t }
      );

      await activityRepository.create(
        {
          organization_id: organizationId,
          customer_id: customerId,
          actor_id: actorUser?.id || null,
          activity_type: ACTIVITY_TYPES.CUSTOMER_RESTORED,
          description: `Customer '${customer.customer_name}' restored to active status`,
          metadata: { restoredAt: new Date().toISOString() },
          correlation_id: correlationId
        },
        { transaction: t }
      );

      await customerPublisher.publish({
        type: CUSTOMER_EVENT_TYPES.CUSTOMER_RESTORED,
        aggregateType: 'customer',
        aggregateId: customer.id,
        organizationId,
        actorId: actorUser?.id || null,
        data: {
          id: customer.id,
          organization_id: organizationId,
          customer_code: customer.customer_code,
          restored_by: actorUser?.id || null,
          restored_at: new Date()
        },
        correlationId,
        transaction: t
      });

      return customer;
    });
  }

  /**
   * Contacts Management
   */
  async addContact(organizationId, customerId, actorUser, payload, correlationId) {
    const validated = validateCreateContact(payload);

    return withCustomerLock(customerId, () =>
      sequelize.transaction(async (t) => {
        await this._requireMutableCustomer(organizationId, customerId, t);

        if (validated.isPrimary) {
          await contactRepository.clearPrimaryFlags(organizationId, customerId, { transaction: t });
        }

        const contact = await contactRepository.create(
          {
            organization_id: organizationId,
            customer_id: customerId,
            contact_name: validated.contactName,
            designation: validated.designation || null,
            email: validated.email || null,
            phone: validated.phone || null,
            alternate_phone: validated.alternatePhone || null,
            is_primary: validated.isPrimary,
            department: validated.department || null,
            status: validated.status || 'active'
          },
          { transaction: t }
        );

        await activityRepository.create(
          {
            organization_id: organizationId,
            customer_id: customerId,
            actor_id: actorUser?.id || null,
            activity_type: ACTIVITY_TYPES.CONTACT_ADDED,
            description: `Contact '${contact.contact_name}' added`,
            metadata: { contactId: contact.id, isPrimary: contact.is_primary },
            correlation_id: correlationId
          },
          { transaction: t }
        );

        await customerPublisher.publish({
          type: CUSTOMER_EVENT_TYPES.CONTACT_ADDED,
          aggregateType: 'customer_contact',
          aggregateId: contact.id,
          organizationId,
          actorId: actorUser?.id || null,
          data: {
            id: contact.id,
            organization_id: organizationId,
            customer_id: customerId,
            contact_name: contact.contact_name,
            is_primary: contact.is_primary
          },
          correlationId,
          transaction: t
        });

        return contact;
      })
    );
  }

  async listContacts(organizationId, customerId) {
    assertUuid(customerId, 'customer ID');
    const customer = await customerRepository.findByOrg(organizationId, customerId);
    if (!customer) {
      throw new NotFoundError('Customer not found in this organization');
    }
    return contactRepository.findByCustomer(organizationId, customerId);
  }

  async getContactById(organizationId, customerId, contactId) {
    assertUuid(customerId, 'customer ID');
    assertUuid(contactId, 'contact ID');
    const contact = await contactRepository.findById(contactId);
    if (!contact || contact.organization_id !== organizationId || contact.customer_id !== customerId) {
      throw new NotFoundError('Contact not found for this customer');
    }
    return contact;
  }

  async updateContact(organizationId, customerId, contactId, actorUser, payload, correlationId) {
    assertUuid(contactId, 'contact ID');
    const validated = validateUpdateContact(payload);

    return withCustomerLock(customerId, () =>
      sequelize.transaction(async (t) => {
        await this._requireMutableCustomer(organizationId, customerId, t);

        const contact = await contactRepository.findById(contactId, { transaction: t });
        if (!contact || contact.organization_id !== organizationId || contact.customer_id !== customerId) {
          throw new NotFoundError('Contact not found for this customer');
        }

        if (validated.isPrimary === true) {
          await contactRepository.clearPrimaryFlags(organizationId, customerId, { transaction: t });
        }

        const updateData = {};
        if (validated.contactName !== undefined) updateData.contact_name = validated.contactName;
        if (validated.designation !== undefined) updateData.designation = validated.designation;
        if (validated.email !== undefined) updateData.email = validated.email;
        if (validated.phone !== undefined) updateData.phone = validated.phone;
        if (validated.alternatePhone !== undefined) updateData.alternate_phone = validated.alternatePhone;
        if (validated.isPrimary !== undefined) updateData.is_primary = validated.isPrimary;
        if (validated.department !== undefined) updateData.department = validated.department;
        if (validated.status !== undefined) updateData.status = validated.status;

        await contactRepository.update(contact, updateData, { transaction: t });

        await activityRepository.create(
          {
            organization_id: organizationId,
            customer_id: customerId,
            actor_id: actorUser?.id || null,
            activity_type: ACTIVITY_TYPES.CONTACT_UPDATED,
            description: `Contact '${contact.contact_name}' updated`,
            metadata: { contactId, updatedFields: Object.keys(updateData) },
            correlation_id: correlationId
          },
          { transaction: t }
        );

        await customerPublisher.publish({
          type: CUSTOMER_EVENT_TYPES.CONTACT_UPDATED,
          aggregateType: 'customer_contact',
          aggregateId: contact.id,
          organizationId,
          actorId: actorUser?.id || null,
          data: {
            id: contact.id,
            organization_id: organizationId,
            customer_id: customerId,
            is_primary: contact.is_primary
          },
          correlationId,
          transaction: t
        });

        return contact;
      })
    );
  }

  async setPrimaryContact(organizationId, customerId, contactId, actorUser, correlationId) {
    assertUuid(contactId, 'contact ID');

    return withCustomerLock(customerId, () =>
      sequelize.transaction(async (t) => {
        await this._requireMutableCustomer(organizationId, customerId, t);

        const contact = await contactRepository.findById(contactId, { transaction: t });
        if (!contact || contact.organization_id !== organizationId || contact.customer_id !== customerId) {
          throw new NotFoundError('Contact not found for this customer');
        }

        if (contact.status !== 'active') {
          throw new BadRequestError('Only active contacts can be designated as primary');
        }

        const updated = await contactRepository.setPrimaryContact(
          organizationId,
          customerId,
          contactId,
          { transaction: t }
        );

        await activityRepository.create(
          {
            organization_id: organizationId,
            customer_id: customerId,
            actor_id: actorUser?.id || null,
            activity_type: ACTIVITY_TYPES.PRIMARY_CONTACT_CHANGED,
            description: `Primary contact designated as '${contact.contact_name}'`,
            metadata: { contactId },
            correlation_id: correlationId
          },
          { transaction: t }
        );

        await customerPublisher.publish({
          type: CUSTOMER_EVENT_TYPES.CONTACT_UPDATED,
          aggregateType: 'customer_contact',
          aggregateId: contact.id,
          organizationId,
          actorId: actorUser?.id || null,
          data: {
            id: contact.id,
            organization_id: organizationId,
            customer_id: customerId,
            is_primary: true
          },
          correlationId,
          transaction: t
        });

        return updated;
      })
    );
  }

  async deleteContact(organizationId, customerId, contactId, actorUser, correlationId) {
    assertUuid(contactId, 'contact ID');

    return sequelize.transaction(async (t) => {
      await this._requireMutableCustomer(organizationId, customerId, t);

      const contact = await contactRepository.findById(contactId, { transaction: t });
      if (!contact || contact.organization_id !== organizationId || contact.customer_id !== customerId) {
        throw new NotFoundError('Contact not found for this customer');
      }

      await contactRepository.delete(contact, { transaction: t });

      await activityRepository.create(
        {
          organization_id: organizationId,
          customer_id: customerId,
          actor_id: actorUser?.id || null,
          activity_type: ACTIVITY_TYPES.CONTACT_DELETED,
          description: `Contact '${contact.contact_name}' removed`,
          metadata: { contactId },
          correlation_id: correlationId
        },
        { transaction: t }
      );

      return { success: true, message: 'Contact deleted successfully' };
    });
  }

  /**
   * Addresses Management
   */
  async addAddress(organizationId, customerId, actorUser, payload, correlationId) {
    const validated = validateCreateAddress(payload);

    return withCustomerLock(customerId, () =>
      sequelize.transaction(async (t) => {
        await this._requireMutableCustomer(organizationId, customerId, t);

        if (validated.isDefault) {
          await addressRepository.clearDefaultFlags(
            organizationId,
            customerId,
            validated.addressType,
            { transaction: t }
          );
        }

        const address = await addressRepository.create(
          {
            organization_id: organizationId,
            customer_id: customerId,
            address_type: validated.addressType,
            address_line_1: validated.addressLine1,
            address_line_2: validated.addressLine2 || null,
            city: validated.city,
            state: validated.state || null,
            postal_code: validated.postalCode || null,
            country: validated.country || 'IN',
            is_default: validated.isDefault
          },
          { transaction: t }
        );

        await activityRepository.create(
          {
            organization_id: organizationId,
            customer_id: customerId,
            actor_id: actorUser?.id || null,
            activity_type: ACTIVITY_TYPES.ADDRESS_ADDED,
            description: `${validated.addressType} address added in ${validated.city}`,
            metadata: {
              addressId: address.id,
              addressType: address.address_type,
              isDefault: address.is_default
            },
            correlation_id: correlationId
          },
          { transaction: t }
        );

        await customerPublisher.publish({
          type: CUSTOMER_EVENT_TYPES.ADDRESS_ADDED,
          aggregateType: 'customer_address',
          aggregateId: address.id,
          organizationId,
          actorId: actorUser?.id || null,
          data: {
            id: address.id,
            organization_id: organizationId,
            customer_id: customerId,
            address_type: address.address_type,
            city: address.city,
            country: address.country
          },
          correlationId,
          transaction: t
        });

        return address;
      })
    );
  }

  async listAddresses(organizationId, customerId) {
    assertUuid(customerId, 'customer ID');
    const customer = await customerRepository.findByOrg(organizationId, customerId);
    if (!customer) {
      throw new NotFoundError('Customer not found in this organization');
    }
    return addressRepository.findByCustomer(organizationId, customerId);
  }

  async getAddressById(organizationId, customerId, addressId) {
    assertUuid(customerId, 'customer ID');
    assertUuid(addressId, 'address ID');
    const address = await addressRepository.findById(addressId);
    if (!address || address.organization_id !== organizationId || address.customer_id !== customerId) {
      throw new NotFoundError('Address not found for this customer');
    }
    return address;
  }

  async updateAddress(organizationId, customerId, addressId, actorUser, payload, correlationId) {
    assertUuid(addressId, 'address ID');
    const validated = validateUpdateAddress(payload);

    return withCustomerLock(customerId, () =>
      sequelize.transaction(async (t) => {
        await this._requireMutableCustomer(organizationId, customerId, t);

        const address = await addressRepository.findById(addressId, { transaction: t });
        if (!address || address.organization_id !== organizationId || address.customer_id !== customerId) {
          throw new NotFoundError('Address not found for this customer');
        }

        const targetType = validated.addressType || address.address_type;
        if (validated.isDefault === true) {
          await addressRepository.clearDefaultFlags(organizationId, customerId, targetType, {
            transaction: t
          });
        }

        const updateData = {};
        if (validated.addressType !== undefined) updateData.address_type = validated.addressType;
        if (validated.addressLine1 !== undefined) updateData.address_line_1 = validated.addressLine1;
        if (validated.addressLine2 !== undefined) updateData.address_line_2 = validated.addressLine2;
        if (validated.city !== undefined) updateData.city = validated.city;
        if (validated.state !== undefined) updateData.state = validated.state;
        if (validated.postalCode !== undefined) updateData.postal_code = validated.postalCode;
        if (validated.country !== undefined) updateData.country = validated.country;
        if (validated.isDefault !== undefined) updateData.is_default = validated.isDefault;

        await addressRepository.update(address, updateData, { transaction: t });

        await activityRepository.create(
          {
            organization_id: organizationId,
            customer_id: customerId,
            actor_id: actorUser?.id || null,
            activity_type: ACTIVITY_TYPES.ADDRESS_UPDATED,
            description: `Customer address updated`,
            metadata: { addressId },
            correlation_id: correlationId
          },
          { transaction: t }
        );

        await customerPublisher.publish({
          type: CUSTOMER_EVENT_TYPES.ADDRESS_UPDATED,
          aggregateType: 'customer_address',
          aggregateId: address.id,
          organizationId,
          actorId: actorUser?.id || null,
          data: {
            id: address.id,
            organization_id: organizationId,
            customer_id: customerId,
            address_type: address.address_type
          },
          correlationId,
          transaction: t
        });

        return address;
      })
    );
  }

  async setDefaultAddress(organizationId, customerId, addressId, actorUser, correlationId) {
    assertUuid(addressId, 'address ID');

    return withCustomerLock(customerId, () =>
      sequelize.transaction(async (t) => {
        await this._requireMutableCustomer(organizationId, customerId, t);

        const address = await addressRepository.findById(addressId, { transaction: t });
        if (!address || address.organization_id !== organizationId || address.customer_id !== customerId) {
          throw new NotFoundError('Address not found for this customer');
        }

        await addressRepository.clearDefaultFlags(
          organizationId,
          customerId,
          address.address_type,
          { transaction: t }
        );

        await addressRepository.update(address, { is_default: true }, { transaction: t });

        await activityRepository.create(
          {
            organization_id: organizationId,
            customer_id: customerId,
            actor_id: actorUser?.id || null,
            activity_type: ACTIVITY_TYPES.DEFAULT_ADDRESS_CHANGED,
            description: `Default ${address.address_type} address updated`,
            metadata: { addressId, addressType: address.address_type },
            correlation_id: correlationId
          },
          { transaction: t }
        );

        await customerPublisher.publish({
          type: CUSTOMER_EVENT_TYPES.ADDRESS_UPDATED,
          aggregateType: 'customer_address',
          aggregateId: address.id,
          organizationId,
          actorId: actorUser?.id || null,
          data: {
            id: address.id,
            organization_id: organizationId,
            customer_id: customerId,
            address_type: address.address_type,
            is_default: true
          },
          correlationId,
          transaction: t
        });

        return address;
      })
    );
  }

  async deleteAddress(organizationId, customerId, addressId, actorUser, correlationId) {
    assertUuid(addressId, 'address ID');

    return sequelize.transaction(async (t) => {
      await this._requireMutableCustomer(organizationId, customerId, t);

      const address = await addressRepository.findById(addressId, { transaction: t });
      if (!address || address.organization_id !== organizationId || address.customer_id !== customerId) {
        throw new NotFoundError('Address not found for this customer');
      }

      await addressRepository.delete(address, { transaction: t });

      await activityRepository.create(
        {
          organization_id: organizationId,
          customer_id: customerId,
          actor_id: actorUser?.id || null,
          activity_type: ACTIVITY_TYPES.ADDRESS_DELETED,
          description: `Customer address removed`,
          metadata: { addressId },
          correlation_id: correlationId
        },
        { transaction: t }
      );

      return { success: true, message: 'Address deleted successfully' };
    });
  }

  /**
   * Tags Management
   */
  async createTag(organizationId, payload) {
    const validated = validateCreateTag(payload);

    const existing = await tagRepository.findByName(organizationId, validated.tagName);
    if (existing) {
      throw new ConflictError(`Tag '${validated.tagName}' already exists in this organization`);
    }

    return tagRepository.create({
      organization_id: organizationId,
      tag_name: validated.tagName,
      description: validated.description || null
    });
  }

  async listTags(organizationId) {
    return tagRepository.listByOrg(organizationId);
  }

  async updateTag(organizationId, tagId, payload) {
    assertUuid(tagId, 'tag ID');
    const validated = validateUpdateTag(payload);
    const tag = await tagRepository.findById(tagId);
    if (!tag || tag.organization_id !== organizationId) {
      throw new NotFoundError('Tag not found in this organization');
    }

    if (validated.tagName && validated.tagName !== tag.tag_name) {
      const existing = await tagRepository.findByName(organizationId, validated.tagName);
      if (existing) {
        throw new ConflictError(`Tag '${validated.tagName}' already exists in this organization`);
      }
    }

    const updateData = {};
    if (validated.tagName !== undefined) updateData.tag_name = validated.tagName;
    if (validated.description !== undefined) updateData.description = validated.description;

    return tagRepository.update(tag, updateData);
  }

  async deleteTag(organizationId, tagId) {
    assertUuid(tagId, 'tag ID');
    const tag = await tagRepository.findById(tagId);
    if (!tag || tag.organization_id !== organizationId) {
      throw new NotFoundError('Tag not found in this organization');
    }
    await tagRepository.delete(tag);
    return { success: true, message: 'Tag deleted successfully' };
  }

  async assignTagsToCustomer(organizationId, customerId, payload, actorUser, correlationId) {
    const { tagIds } = validateAssignTags(payload);

    return sequelize.transaction(async (t) => {
      await this._requireMutableCustomer(organizationId, customerId, t);

      const assignments = [];
      for (const tagId of tagIds) {
        const tag = await tagRepository.findById(tagId, { transaction: t });
        if (!tag || tag.organization_id !== organizationId) {
          throw new NotFoundError(`Tag '${tagId}' not found in this organization`);
        }

        const assignment = await tagRepository.assign(organizationId, customerId, tagId, {
          transaction: t
        });
        assignments.push(assignment);

        await activityRepository.create(
          {
            organization_id: organizationId,
            customer_id: customerId,
            actor_id: actorUser?.id || null,
            activity_type: ACTIVITY_TYPES.TAG_ASSIGNED,
            description: `Tag '${tag.tag_name}' assigned to customer`,
            metadata: { tagId, tagName: tag.tag_name },
            correlation_id: correlationId
          },
          { transaction: t }
        );

        await customerPublisher.publish({
          type: CUSTOMER_EVENT_TYPES.TAG_ASSIGNED,
          aggregateType: 'customer',
          aggregateId: customerId,
          organizationId,
          actorId: actorUser?.id || null,
          data: {
            organization_id: organizationId,
            customer_id: customerId,
            tag_id: tagId,
            tag_name: tag.tag_name
          },
          correlationId,
          transaction: t
        });
      }

      return assignments;
    });
  }

  async assignTag(organizationId, customerId, tagId, actorUser, correlationId) {
    const results = await this.assignTagsToCustomer(
      organizationId,
      customerId,
      { tagIds: [tagId] },
      actorUser,
      correlationId
    );
    return results[0];
  }

  async removeTagFromCustomer(organizationId, customerId, tagId, actorUser, correlationId) {
    assertUuid(tagId, 'tag ID');

    return sequelize.transaction(async (t) => {
      await this._requireMutableCustomer(organizationId, customerId, t);

      const count = await tagRepository.removeAssignment(organizationId, customerId, tagId, {
        transaction: t
      });

      await activityRepository.create(
        {
          organization_id: organizationId,
          customer_id: customerId,
          actor_id: actorUser?.id || null,
          activity_type: ACTIVITY_TYPES.TAG_REMOVED,
          description: `Tag removed from customer`,
          metadata: { tagId },
          correlation_id: correlationId
        },
        { transaction: t }
      );

      await customerPublisher.publish({
        type: CUSTOMER_EVENT_TYPES.TAG_REMOVED,
        aggregateType: 'customer',
        aggregateId: customerId,
        organizationId,
        actorId: actorUser?.id || null,
        data: {
          organization_id: organizationId,
          customer_id: customerId,
          tag_id: tagId
        },
        correlationId,
        transaction: t
      });

      return { success: true, removedCount: count };
    });
  }

  async removeTag(organizationId, customerId, tagId, actorUser, correlationId) {
    return this.removeTagFromCustomer(organizationId, customerId, tagId, actorUser, correlationId);
  }

  /**
   * Credit Terms Management
   */
  async getCreditTerms(organizationId, customerId) {
    assertUuid(customerId, 'customer ID');
    const customer = await customerRepository.findByOrg(organizationId, customerId);
    if (!customer) {
      throw new NotFoundError('Customer not found in this organization');
    }

    return {
      customerId: customer.id,
      customerName: customer.customer_name,
      customerCode: customer.customer_code,
      currency: customer.currency,
      creditLimit: formatMoney(customer.credit_limit),
      paymentTermsDays: customer.payment_terms_days,
      creditStatus: customer.credit_status,
      creditNotes: customer.credit_notes
    };
  }

  async updateCreditTerms(organizationId, customerId, actorUser, payload, correlationId) {
    const validated = validateCreditTerms(payload);

    return sequelize.transaction(async (t) => {
      const customer = await this._requireMutableCustomer(organizationId, customerId, t);

      const updateData = { updated_by: actorUser?.id || null };
      if (validated.creditLimit !== undefined) updateData.credit_limit = formatMoney(validated.creditLimit);
      if (validated.paymentTermsDays !== undefined) updateData.payment_terms_days = validated.paymentTermsDays;
      if (validated.currency !== undefined) updateData.currency = validated.currency;
      if (validated.creditStatus !== undefined) updateData.credit_status = validated.creditStatus;
      if (validated.creditNotes !== undefined) updateData.credit_notes = validated.creditNotes;

      await customerRepository.update(customer, updateData, { transaction: t });

      await activityRepository.create(
        {
          organization_id: organizationId,
          customer_id: customerId,
          actor_id: actorUser?.id || null,
          activity_type: ACTIVITY_TYPES.CREDIT_TERMS_UPDATED,
          description: `Credit terms updated: Limit=${customer.credit_limit}, Terms=${customer.payment_terms_days} days`,
          metadata: {
            creditLimit: formatMoney(customer.credit_limit),
            paymentTermsDays: customer.payment_terms_days,
            currency: customer.currency,
            creditStatus: customer.credit_status
          },
          correlation_id: correlationId
        },
        { transaction: t }
      );

      await customerPublisher.publish({
        type: CUSTOMER_EVENT_TYPES.CREDIT_TERMS_UPDATED,
        aggregateType: 'customer',
        aggregateId: customer.id,
        organizationId,
        actorId: actorUser?.id || null,
        data: {
          organization_id: organizationId,
          customer_id: customer.id,
          credit_limit: formatMoney(customer.credit_limit),
          payment_terms_days: customer.payment_terms_days,
          currency: customer.currency,
          credit_status: customer.credit_status,
          updated_by: actorUser?.id || null
        },
        correlationId,
        transaction: t
      });

      return {
        customerId: customer.id,
        creditLimit: formatMoney(customer.credit_limit),
        paymentTermsDays: customer.payment_terms_days,
        currency: customer.currency,
        creditStatus: customer.credit_status,
        creditNotes: customer.credit_notes
      };
    });
  }

  /**
   * Duplicate Detection
   */
  async checkDuplicates(organizationId, payload) {
    const validated = validateCheckDuplicates(payload);
    return duplicateDetectionService.checkDuplicates(organizationId, validated);
  }

  /**
   * Notes Management
   */
  async addNote(organizationId, customerId, actorUser, payload, correlationId) {
    const validated = validateCreateNote(payload);

    return sequelize.transaction(async (t) => {
      await this._requireMutableCustomer(organizationId, customerId, t);

      const note = await noteRepository.create(
        {
          organization_id: organizationId,
          customer_id: customerId,
          note: validated.note,
          created_by: actorUser?.id
        },
        { transaction: t }
      );

      await activityRepository.create(
        {
          organization_id: organizationId,
          customer_id: customerId,
          actor_id: actorUser?.id || null,
          activity_type: ACTIVITY_TYPES.NOTE_ADDED,
          description: 'Note added to customer profile',
          metadata: { noteId: note.id },
          correlation_id: correlationId
        },
        { transaction: t }
      );

      return note;
    });
  }

  async listNotes(organizationId, customerId) {
    assertUuid(customerId, 'customer ID');
    const customer = await customerRepository.findByOrg(organizationId, customerId);
    if (!customer) {
      throw new NotFoundError('Customer not found in this organization');
    }
    return noteRepository.listByCustomer(organizationId, customerId);
  }

  /**
   * Activity Timeline
   */
  async getActivityTimeline(organizationId, customerId, query = {}) {
    assertUuid(customerId, 'customer ID');
    const customer = await customerRepository.findByOrg(organizationId, customerId);
    if (!customer) {
      throw new NotFoundError('Customer not found in this organization');
    }

    const page = Math.max(1, parseInt(query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 50));
    const offset = query.offset !== undefined ? Math.max(0, parseInt(query.offset, 10) || 0) : (page - 1) * limit;

    const { total, activities } = await activityRepository.listByCustomer(
      organizationId,
      customerId,
      { limit, offset }
    );

    return {
      activities,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  async listActivity(organizationId, customerId, query = {}) {
    return this.getActivityTimeline(organizationId, customerId, query);
  }

  /**
   * Bulk Customer Creation (Preparation for future Imports Service with Idempotency)
   */
  async bulkCreateCustomers(organizationId, actorUser, payload, correlationId, headerIdempotencyKey = null, options = {}) {
    const validated = validateBulkCustomers(payload);
    const idempotencyKey = headerIdempotencyKey || validated.idempotencyKey;

    if (idempotencyKey) {
      const cacheKey = `customers:bulk:${organizationId}:${idempotencyKey}`;
      if (bulkIdempotencyStore.has(cacheKey)) {
        return { ...bulkIdempotencyStore.get(cacheKey), idempotentReplay: true };
      }
      if (isRedisAvailable()) {
        try {
          const cached = await getRedisClient().get(cacheKey);
          if (cached) {
            return { ...JSON.parse(cached), idempotentReplay: true };
          }
        } catch (_err) {
          // ignore
        }
      }
    }

    const results = [];

    for (let index = 0; index < validated.customers.length; index++) {
      const item = validated.customers[index];
      try {
        const created = await this.createCustomer(organizationId, actorUser, item, correlationId, options);
        results.push({
          rowIndex: index,
          success: true,
          customerName: created.customer_name,
          customerId: created.id,
          customerCode: created.customer_code
        });
      } catch (err) {
        results.push({
          rowIndex: index,
          success: false,
          customerName: item?.customerName || item?.customer_name || null,
          error: err.message
        });
      }
    }

    const succeeded = results.filter((r) => r.success).length;
    const failed = results.filter((r) => !r.success).length;

    const response = {
      total: validated.customers.length,
      succeeded,
      failed,
      results
    };

    if (idempotencyKey) {
      const cacheKey = `customers:bulk:${organizationId}:${idempotencyKey}`;
      bulkIdempotencyStore.set(cacheKey, response);
      if (isRedisAvailable()) {
        try {
          await getRedisClient().setex(cacheKey, 86400, JSON.stringify(response));
        } catch (_err) {
          // ignore
        }
      }
    }

    return response;
  }

  /**
   * Real-time Dashboard Statistics
   */
  async getDashboardStats(organizationId) {
    const total = await customerRepository.count(organizationId);
    const active = await customerRepository.count(organizationId, { status: CUSTOMER_STATUS.ACTIVE });
    const inactive = await customerRepository.count(organizationId, { status: CUSTOMER_STATUS.INACTIVE });
    const archived = await customerRepository.count(organizationId, { status: CUSTOMER_STATUS.ARCHIVED });
    const business = await customerRepository.count(organizationId, { customer_type: 'business' });
    const individual = await customerRepository.count(organizationId, { customer_type: 'individual' });

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const recent = await customerRepository.count(organizationId, {
      created_at: {
        [sequelize.Sequelize.Op.gte]: thirtyDaysAgo
      }
    });

    return {
      total,
      active,
      inactive,
      archived,
      business,
      individual,
      recent
    };
  }
}

export const customerService = new CustomerService();
