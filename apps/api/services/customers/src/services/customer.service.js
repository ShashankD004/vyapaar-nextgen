import { sequelize } from '../config/database.js';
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
  validateBulkCustomers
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
  validateUpdateTag
} from '../validators/tag.validator.js';
import { validateCreateNote } from '../validators/note.validator.js';
import {
  NotFoundError,
  ConflictError,
  BadRequestError
} from '@vyapaar/shared';

export class CustomerService {
  /**
   * Creates a new customer within the organization context.
   */
  async createCustomer(organizationId, actorUser, payload, correlationId) {
    const validated = validateCreateCustomer(payload);

    return sequelize.transaction(async (t) => {
      // 1. Determine customer code
      let customerCode = validated.customerCode;
      if (!customerCode || customerCode.trim() === '') {
        customerCode = await customerCodeService.generateCode(organizationId, 'CUS-', { transaction: t });
      } else {
        const existing = await customerRepository.findByCode(organizationId, customerCode, { transaction: t });
        if (existing) {
          throw new ConflictError(`Customer code '${customerCode}' already exists in this organization`);
        }
      }

      // 2. Create customer record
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
          credit_limit: validated.creditLimit !== undefined && validated.creditLimit !== null ? validated.creditLimit : 0.0,
          payment_terms_days: validated.paymentTermsDays || 0,
          status: CUSTOMER_STATUS.ACTIVE,
          notes: validated.notes || null,
          created_by: actorUser?.id || null,
          updated_by: actorUser?.id || null
        },
        { transaction: t }
      );

      // 3. Optional embedded initial primary contact
      if (Array.isArray(validated.contacts) && validated.contacts.length > 0) {
        for (let i = 0; i < validated.contacts.length; i++) {
          const c = validated.contacts[i];
          await contactRepository.create(
            {
              organization_id: organizationId,
              customer_id: customer.id,
              contact_name: c.contactName || c.contact_name,
              designation: c.designation || null,
              email: c.email || null,
              phone: c.phone || null,
              alternate_phone: c.alternatePhone || c.alternate_phone || null,
              is_primary: c.isPrimary !== undefined ? c.isPrimary : i === 0,
              department: c.department || null,
              status: 'active'
            },
            { transaction: t }
          );
        }
      }

      // 4. Optional embedded billing/shipping addresses
      if (validated.billingAddress) {
        const ba = validated.billingAddress;
        await addressRepository.create(
          {
            organization_id: organizationId,
            customer_id: customer.id,
            address_type: 'billing',
            address_line_1: ba.addressLine1 || ba.address_line_1,
            address_line_2: ba.addressLine2 || ba.address_line_2 || null,
            city: ba.city,
            state: ba.state || null,
            postal_code: ba.postalCode || ba.postal_code || null,
            country: ba.country || 'IN',
            is_default: true
          },
          { transaction: t }
        );
      }

      if (validated.shippingAddress) {
        const sa = validated.shippingAddress;
        await addressRepository.create(
          {
            organization_id: organizationId,
            customer_id: customer.id,
            address_type: 'shipping',
            address_line_1: sa.addressLine1 || sa.address_line_1,
            address_line_2: sa.addressLine2 || sa.address_line_2 || null,
            city: sa.city,
            state: sa.state || null,
            postal_code: sa.postalCode || sa.postal_code || null,
            country: sa.country || 'IN',
            is_default: true
          },
          { transaction: t }
        );
      }

      // 5. Activity timeline record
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

      // 6. Transactional Outbox Event
      await customerPublisher.publish({
        type: CUSTOMER_EVENT_TYPES.CUSTOMER_CREATED,
        aggregateType: 'customer',
        aggregateId: customer.id,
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
    const page = Math.max(1, parseInt(query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
    const offset = (page - 1) * limit;

    const { total, customers } = await customerRepository.list(organizationId, {
      search: query.search,
      status: query.status,
      customerType: query.customerType || query.customer_type,
      category: query.category,
      industry: query.industry,
      hasGstin: query.hasGstin !== undefined ? query.hasGstin === 'true' : undefined,
      tagId: query.tagId,
      sortBy: query.sortBy || 'created_at',
      sortOrder: query.sortOrder || 'DESC',
      limit,
      offset
    });

    return {
      customers,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  /**
   * Retrieves single customer with all child relations.
   */
  async getCustomer(organizationId, customerId) {
    const customer = await customerRepository.findByOrg(organizationId, customerId, {
      includeRelations: true
    });

    if (!customer) {
      throw new NotFoundError('Customer not found in this organization');
    }

    return customer;
  }

  /**
   * Updates customer profile.
   */
  async updateCustomer(organizationId, customerId, actorUser, payload, correlationId) {
    const validated = validateUpdateCustomer(payload);

    return sequelize.transaction(async (t) => {
      const customer = await customerRepository.findByOrg(organizationId, customerId, {
        transaction: t
      });

      if (!customer) {
        throw new NotFoundError('Customer not found in this organization');
      }

      if (customer.status === CUSTOMER_STATUS.ARCHIVED) {
        throw new BadRequestError('Cannot update an archived customer. Restore the customer first.');
      }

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
      if (validated.creditLimit !== undefined) updateData.credit_limit = validated.creditLimit;
      if (validated.paymentTermsDays !== undefined) updateData.payment_terms_days = validated.paymentTermsDays;
      if (validated.status !== undefined) updateData.status = validated.status;
      if (validated.notes !== undefined) updateData.notes = validated.notes;

      await customerRepository.update(customer, updateData, { transaction: t });

      // Record activity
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

      // Publish event
      await customerPublisher.publish({
        type: CUSTOMER_EVENT_TYPES.CUSTOMER_UPDATED,
        aggregateType: 'customer',
        aggregateId: customer.id,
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
   * Soft-archives customer.
   */
  async archiveCustomer(organizationId, customerId, actorUser, correlationId) {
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

      // Record activity
      await activityRepository.create(
        {
          organization_id: organizationId,
          customer_id: customerId,
          actor_id: actorUser?.id || null,
          activity_type: ACTIVITY_TYPES.CUSTOMER_ARCHIVED,
          description: `Customer '${customer.customer_name}' archived`,
          metadata: { archivedAt: new Date().toISOString() },
          correlation_id: correlationId
        },
        { transaction: t }
      );

      // Outbox Event
      await customerPublisher.publish({
        type: CUSTOMER_EVENT_TYPES.CUSTOMER_ARCHIVED,
        aggregateType: 'customer',
        aggregateId: customer.id,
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
   * Restores an archived customer to active status.
   */
  async restoreCustomer(organizationId, customerId, actorUser, correlationId) {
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

      // Record activity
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

      // Outbox Event
      await customerPublisher.publish({
        type: CUSTOMER_EVENT_TYPES.CUSTOMER_RESTORED,
        aggregateType: 'customer',
        aggregateId: customer.id,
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

    return sequelize.transaction(async (t) => {
      const customer = await customerRepository.findByOrg(organizationId, customerId, { transaction: t });
      if (!customer) {
        throw new NotFoundError('Customer not found in this organization');
      }
      if (customer.status === CUSTOMER_STATUS.ARCHIVED) {
        throw new BadRequestError('Cannot add contacts to an archived customer');
      }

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
    });
  }

  async listContacts(organizationId, customerId) {
    const customer = await customerRepository.findByOrg(organizationId, customerId);
    if (!customer) {
      throw new NotFoundError('Customer not found in this organization');
    }
    return contactRepository.findByCustomer(organizationId, customerId);
  }

  async updateContact(organizationId, customerId, contactId, actorUser, payload, correlationId) {
    const validated = validateUpdateContact(payload);

    return sequelize.transaction(async (t) => {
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
    });
  }

  async deleteContact(organizationId, customerId, contactId, actorUser, correlationId) {
    return sequelize.transaction(async (t) => {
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

    return sequelize.transaction(async (t) => {
      const customer = await customerRepository.findByOrg(organizationId, customerId, { transaction: t });
      if (!customer) {
        throw new NotFoundError('Customer not found in this organization');
      }
      if (customer.status === CUSTOMER_STATUS.ARCHIVED) {
        throw new BadRequestError('Cannot add addresses to an archived customer');
      }

      if (validated.isDefault) {
        await addressRepository.clearDefaultFlags(organizationId, customerId, validated.addressType, { transaction: t });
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
          metadata: { addressId: address.id, addressType: address.address_type, isDefault: address.is_default },
          correlation_id: correlationId
        },
        { transaction: t }
      );

      await customerPublisher.publish({
        type: CUSTOMER_EVENT_TYPES.ADDRESS_ADDED,
        aggregateType: 'customer_address',
        aggregateId: address.id,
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
    });
  }

  async listAddresses(organizationId, customerId) {
    const customer = await customerRepository.findByOrg(organizationId, customerId);
    if (!customer) {
      throw new NotFoundError('Customer not found in this organization');
    }
    return addressRepository.findByCustomer(organizationId, customerId);
  }

  async updateAddress(organizationId, customerId, addressId, actorUser, payload, correlationId) {
    const validated = validateUpdateAddress(payload);

    return sequelize.transaction(async (t) => {
      const address = await addressRepository.findById(addressId, { transaction: t });
      if (!address || address.organization_id !== organizationId || address.customer_id !== customerId) {
        throw new NotFoundError('Address not found for this customer');
      }

      const targetType = validated.addressType || address.address_type;
      if (validated.isDefault === true) {
        await addressRepository.clearDefaultFlags(organizationId, customerId, targetType, { transaction: t });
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
    });
  }

  async deleteAddress(organizationId, customerId, addressId, actorUser, correlationId) {
    return sequelize.transaction(async (t) => {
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
    const tag = await tagRepository.findById(tagId);
    if (!tag || tag.organization_id !== organizationId) {
      throw new NotFoundError('Tag not found in this organization');
    }
    await tagRepository.delete(tag);
    return { success: true, message: 'Tag deleted successfully' };
  }

  async assignTag(organizationId, customerId, tagId, actorUser, correlationId) {
    return sequelize.transaction(async (t) => {
      const customer = await customerRepository.findByOrg(organizationId, customerId, { transaction: t });
      if (!customer) {
        throw new NotFoundError('Customer not found in this organization');
      }

      const tag = await tagRepository.findById(tagId, { transaction: t });
      if (!tag || tag.organization_id !== organizationId) {
        throw new NotFoundError('Tag not found in this organization');
      }

      const assignment = await tagRepository.assign(organizationId, customerId, tagId, { transaction: t });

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
        data: {
          organization_id: organizationId,
          customer_id: customerId,
          tag_id: tagId,
          tag_name: tag.tag_name
        },
        correlationId,
        transaction: t
      });

      return assignment;
    });
  }

  async removeTag(organizationId, customerId, tagId, actorUser, correlationId) {
    return sequelize.transaction(async (t) => {
      const customer = await customerRepository.findByOrg(organizationId, customerId, { transaction: t });
      if (!customer) {
        throw new NotFoundError('Customer not found in this organization');
      }

      const count = await tagRepository.removeAssignment(organizationId, customerId, tagId, { transaction: t });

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

  /**
   * Credit Terms Management
   */
  async getCreditTerms(organizationId, customerId) {
    const customer = await customerRepository.findByOrg(organizationId, customerId);
    if (!customer) {
      throw new NotFoundError('Customer not found in this organization');
    }

    return {
      customerId: customer.id,
      customerName: customer.customer_name,
      customerCode: customer.customer_code,
      currency: customer.currency,
      creditLimit: customer.credit_limit,
      paymentTermsDays: customer.payment_terms_days
    };
  }

  async updateCreditTerms(organizationId, customerId, actorUser, payload, correlationId) {
    const validated = validateCreditTerms(payload);

    return sequelize.transaction(async (t) => {
      const customer = await customerRepository.findByOrg(organizationId, customerId, { transaction: t });
      if (!customer) {
        throw new NotFoundError('Customer not found in this organization');
      }

      const updateData = { updated_by: actorUser?.id || null };
      if (validated.creditLimit !== undefined) updateData.credit_limit = validated.creditLimit;
      if (validated.paymentTermsDays !== undefined) updateData.payment_terms_days = validated.paymentTermsDays;
      if (validated.currency !== undefined) updateData.currency = validated.currency;

      await customerRepository.update(customer, updateData, { transaction: t });

      await activityRepository.create(
        {
          organization_id: organizationId,
          customer_id: customerId,
          actor_id: actorUser?.id || null,
          activity_type: ACTIVITY_TYPES.CREDIT_TERMS_UPDATED,
          description: `Credit terms updated: Limit=${customer.credit_limit}, Terms=${customer.payment_terms_days} days`,
          metadata: {
            creditLimit: customer.credit_limit,
            paymentTermsDays: customer.payment_terms_days,
            currency: customer.currency
          },
          correlation_id: correlationId
        },
        { transaction: t }
      );

      await customerPublisher.publish({
        type: CUSTOMER_EVENT_TYPES.CREDIT_TERMS_UPDATED,
        aggregateType: 'customer',
        aggregateId: customer.id,
        data: {
          organization_id: organizationId,
          customer_id: customer.id,
          credit_limit: customer.credit_limit,
          payment_terms_days: customer.payment_terms_days,
          currency: customer.currency,
          updated_by: actorUser?.id || null
        },
        correlationId,
        transaction: t
      });

      return {
        customerId: customer.id,
        creditLimit: customer.credit_limit,
        paymentTermsDays: customer.payment_terms_days,
        currency: customer.currency
      };
    });
  }

  /**
   * Duplicate Detection Endpoint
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
      const customer = await customerRepository.findByOrg(organizationId, customerId, { transaction: t });
      if (!customer) {
        throw new NotFoundError('Customer not found in this organization');
      }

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
    const customer = await customerRepository.findByOrg(organizationId, customerId);
    if (!customer) {
      throw new NotFoundError('Customer not found in this organization');
    }
    return noteRepository.listByCustomer(organizationId, customerId);
  }

  /**
   * Activity Timeline
   */
  async listActivity(organizationId, customerId, query = {}) {
    const customer = await customerRepository.findByOrg(organizationId, customerId);
    if (!customer) {
      throw new NotFoundError('Customer not found in this organization');
    }

    const page = Math.max(1, parseInt(query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 50));
    const offset = (page - 1) * limit;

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

  /**
   * Bulk Customer Creation (Internal batch preparation for future Imports Service)
   */
  async bulkCreateCustomers(organizationId, actorUser, payload, correlationId) {
    const validated = validateBulkCustomers(payload);
    const results = [];

    for (const item of validated.customers) {
      try {
        const created = await this.createCustomer(organizationId, actorUser, item, correlationId);
        results.push({
          success: true,
          customerName: item.customerName,
          customerId: created.id,
          customerCode: created.customer_code
        });
      } catch (err) {
        results.push({
          success: false,
          customerName: item.customerName,
          error: err.message
        });
      }
    }

    const succeeded = results.filter((r) => r.success).length;
    const failed = results.filter((r) => !r.success).length;

    return {
      total: validated.customers.length,
      succeeded,
      failed,
      results
    };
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

    // Added in last 30 days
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
