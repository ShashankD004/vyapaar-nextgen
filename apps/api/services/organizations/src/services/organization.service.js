import { sequelize } from '../config/database.js';
import { organizationRepository } from '../repositories/organization.repository.js';
import { membershipRepository } from '../repositories/membership.repository.js';
import { settingsRepository } from '../repositories/settings.repository.js';
import { organizationPublisher, ORG_EVENT_TYPES } from '../events/organization.publisher.js';
import {
  validateCreateOrganization,
  validateUpdateOrganization,
  validateSuspendOrganization
} from '../validators/organization.validator.js';
import { ConflictError, NotFoundError, BadRequestError } from '@vyapaar/shared';

export class OrganizationService {
  async createOrganization(userId, payload, correlationId) {
    const validated = validateCreateOrganization(payload);

    // Enforce one private shop per ordinary shopkeeper owner account
    if (process.env.ALLOW_MULTI_ORG_CREATE !== 'true') {
      const existingOwned = await membershipRepository.findOwnedByUser(userId);
      if (existingOwned) {
        const existingOrg = await organizationRepository.findById(existingOwned.organization_id, {
          includeSettings: true
        });
        if (existingOrg && existingOrg.organization_code === validated.organization_code) {
          return {
            ...existingOrg.toJSON(),
            current_user_role: 'owner',
            current_user_status: existingOwned.membership_status
          };
        }
        throw new ConflictError('A shopkeeper account may own only one private shop');
      }
    }

    // Enforce uniqueness of organization_code
    const codeExists = await organizationRepository.existsByCode(validated.organization_code);
    if (codeExists) {
      throw new ConflictError(`Organization code '${validated.organization_code}' is already registered`);
    }

    const { settings: customSettings, ...orgFields } = validated;

    // Atomic transaction for Organization + Settings + Owner Membership + Outbox
    const result = await sequelize.transaction(async (t) => {
      // 1. Create Organization
      const organization = await organizationRepository.create(
        {
          ...orgFields,
          created_by: userId,
          status: 'active'
        },
        { transaction: t }
      );

      // 2. Create Organization Settings
      const settings = await settingsRepository.create(
        {
          organization_id: organization.id,
          default_currency: customSettings?.default_currency || 'INR',
          timezone: customSettings?.timezone || 'Asia/Kolkata',
          date_format: customSettings?.date_format || 'DD/MM/YYYY',
          fiscal_year_start_month: customSettings?.fiscal_year_start_month ?? 4,
          default_language: customSettings?.default_language || 'en',
          notification_preferences: customSettings?.notification_preferences || { email: true, inApp: true }
        },
        { transaction: t }
      );

      // 3. Create initial Owner Membership
      const membership = await membershipRepository.create(
        {
          organization_id: organization.id,
          user_id: userId,
          membership_role: 'owner',
          membership_status: 'active',
          joined_at: new Date()
        },
        { transaction: t }
      );

      // 4. Record transactional events
      await organizationPublisher.publish({
        type: ORG_EVENT_TYPES.ORGANIZATION_CREATED,
        aggregateType: 'organization',
        aggregateId: organization.id,
        data: {
          id: organization.id,
          name: organization.name,
          legal_name: organization.legal_name,
          organization_code: organization.organization_code,
          business_email: organization.business_email,
          country: organization.country,
          status: organization.status,
          created_by: userId,
          created_at: organization.created_at
        },
        correlationId,
        transaction: t
      });

      await organizationPublisher.publish({
        type: ORG_EVENT_TYPES.MEMBERSHIP_CREATED,
        aggregateType: 'organization_member',
        aggregateId: membership.id,
        data: {
          id: membership.id,
          organization_id: organization.id,
          user_id: userId,
          membership_role: 'owner',
          membership_status: 'active',
          created_at: membership.created_at
        },
        correlationId,
        transaction: t
      });

      return {
        ...organization.toJSON(),
        settings: settings.toJSON(),
        current_user_role: 'owner',
        current_user_status: 'active'
      };
    });

    if (process.env.NODE_ENV !== 'test' && result?.id) {
      const acUrl = process.env.ACCESS_CONTROL_SERVICE_URL || 'http://localhost:4003';
      try {
        await fetch(`${acUrl}/api/v1/access-control/internal/provision-owner`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ organizationId: result.id, userId }),
          signal: AbortSignal.timeout(3000)
        });
      } catch {
        // Non-fatal if access-control is offline during isolated runs
      }
    }

    return result;
  }

  async getOrganization(organizationId) {
    const organization = await organizationRepository.findById(organizationId, { includeSettings: true });
    if (!organization) {
      throw new NotFoundError('Organization not found');
    }
    return organization;
  }

  async listUserOrganizations(userId, { status, page = 1, limit = 20 } = {}) {
    const parsedPage = Math.max(1, parseInt(page, 10) || 1);
    const parsedLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const offset = (parsedPage - 1) * parsedLimit;

    const { total, organizations } = await organizationRepository.listByUser(userId, {
      status,
      limit: parsedLimit,
      offset
    });

    return {
      organizations,
      pagination: {
        page: parsedPage,
        limit: parsedLimit,
        total,
        totalPages: Math.ceil(total / parsedLimit)
      }
    };
  }

  async updateOrganization(organizationId, payload, correlationId) {
    const validated = validateUpdateOrganization(payload);

    const organization = await organizationRepository.findById(organizationId);
    if (!organization) {
      throw new NotFoundError('Organization not found');
    }

    const updated = await organizationRepository.update(organizationId, validated);

    await organizationPublisher.publish({
      type: ORG_EVENT_TYPES.ORGANIZATION_UPDATED,
      aggregateType: 'organization',
      aggregateId: organizationId,
      data: {
        id: organizationId,
        name: updated.name,
        legal_name: updated.legal_name,
        business_email: updated.business_email,
        business_phone: updated.business_phone,
        website: updated.website,
        gstin: updated.gstin,
        business_address: updated.business_address,
        country: updated.country,
        updated_at: updated.updated_at
      },
      correlationId
    });

    return updated;
  }

  async suspendOrganization(organizationId, payload, correlationId) {
    const validated = validateSuspendOrganization(payload || {});

    const organization = await organizationRepository.findById(organizationId);
    if (!organization) {
      throw new NotFoundError('Organization not found');
    }

    if (organization.status === 'suspended') {
      throw new BadRequestError('Organization is already suspended');
    }

    const updated = await organizationRepository.updateStatus(organizationId, 'suspended');

    await organizationPublisher.publish({
      type: ORG_EVENT_TYPES.ORGANIZATION_SUSPENDED,
      aggregateType: 'organization',
      aggregateId: organizationId,
      data: {
        id: organizationId,
        reason: validated.reason || 'Administrative action',
        suspended_at: new Date().toISOString()
      },
      correlationId
    });

    return updated;
  }

  async reactivateOrganization(organizationId, correlationId) {
    const organization = await organizationRepository.findById(organizationId);
    if (!organization) {
      throw new NotFoundError('Organization not found');
    }

    if (organization.status === 'active') {
      throw new BadRequestError('Organization is already active');
    }

    const updated = await organizationRepository.updateStatus(organizationId, 'active');

    await organizationPublisher.publish({
      type: ORG_EVENT_TYPES.ORGANIZATION_REACTIVATED,
      aggregateType: 'organization',
      aggregateId: organizationId,
      data: {
        id: organizationId,
        reactivated_at: new Date().toISOString()
      },
      correlationId
    });

    return updated;
  }
}

export const organizationService = new OrganizationService();

