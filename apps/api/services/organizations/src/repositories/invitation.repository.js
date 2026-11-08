import { Op } from 'sequelize';
import { OrganizationInvitation, Organization } from '../models/index.js';

export class InvitationRepository {
  async create(data, options = {}) {
    return OrganizationInvitation.create(data, options);
  }

  async findById(id, options = {}) {
    return OrganizationInvitation.findByPk(id, {
      include: options.includeOrg ? [{ model: Organization, as: 'organization' }] : undefined,
      transaction: options.transaction
    });
  }

  async findByTokenHash(tokenHash, options = {}) {
    return OrganizationInvitation.findOne({
      where: { invitation_token_hash: tokenHash },
      include: [{ model: Organization, as: 'organization' }],
      transaction: options.transaction
    });
  }

  async findPendingByEmail(organizationId, email, options = {}) {
    return OrganizationInvitation.findOne({
      where: {
        organization_id: organizationId,
        invited_email: email.toLowerCase().trim(),
        status: 'pending',
        expires_at: { [Op.gt]: new Date() }
      },
      transaction: options.transaction
    });
  }

  async listInvitations(organizationId, { status, limit = 20, offset = 0 } = {}, options = {}) {
    const where = { organization_id: organizationId };
    if (status) {
      where.status = status;
    }

    const { count, rows } = await OrganizationInvitation.findAndCountAll({
      where,
      limit,
      offset,
      order: [['created_at', 'DESC']],
      transaction: options.transaction
    });

    return { total: count, invitations: rows };
  }

  async update(id, data, options = {}) {
    const record = await this.findById(id, options);
    if (!record) return null;
    return record.update(data, options);
  }

  async markAccepted(id, acceptedAt = new Date(), options = {}) {
    return this.update(id, { status: 'accepted', accepted_at: acceptedAt }, options);
  }

  async markRevoked(id, revokedAt = new Date(), options = {}) {
    return this.update(id, { status: 'revoked', revoked_at: revokedAt }, options);
  }
}

export const invitationRepository = new InvitationRepository();
