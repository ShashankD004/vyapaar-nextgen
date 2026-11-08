import { sequelize } from '../config/database.js';
import { config } from '../config/env.js';
import { invitationRepository } from '../repositories/invitation.repository.js';
import { membershipRepository } from '../repositories/membership.repository.js';
import { organizationRepository } from '../repositories/organization.repository.js';
import { emailService } from './email.service.js';
import { generateSecureToken, hashToken } from '../utils/tokenHash.js';
import { organizationPublisher, ORG_EVENT_TYPES } from '../events/organization.publisher.js';
import {
  validateCreateInvitation,
  validateAcceptInvitation
} from '../validators/invitation.validator.js';
import { NotFoundError, ConflictError, ForbiddenError, BadRequestError } from '@vyapaar/shared';

export class InvitationService {
  async createInvitation(organizationId, actorUser, payload, correlationId) {
    const validated = validateCreateInvitation(payload);
    const email = validated.email.toLowerCase().trim();

    const organization = await organizationRepository.findById(organizationId);
    if (!organization) {
      throw new NotFoundError('Organization not found');
    }

    // Check if an unexpired pending invitation already exists for this email
    const existingInvite = await invitationRepository.findPendingByEmail(organizationId, email);
    if (existingInvite) {
      throw new ConflictError(`An active invitation is already pending for '${email}'`);
    }

    const rawToken = generateSecureToken();
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(Date.now() + config.invitationTokenTtlSec * 1000);

    const invitation = await invitationRepository.create({
      organization_id: organizationId,
      invited_email: email,
      invited_by: actorUser.id,
      invitation_token_hash: tokenHash,
      proposed_membership_role: validated.role,
      status: 'pending',
      expires_at: expiresAt
    });

    // Send or simulate invitation email
    await emailService.sendOrganizationInvitation({
      email,
      organizationName: organization.name,
      invitedByEmail: actorUser.email,
      token: rawToken,
      role: validated.role
    });

    await organizationPublisher.publish({
      type: ORG_EVENT_TYPES.INVITATION_CREATED,
      aggregateType: 'organization_invitation',
      aggregateId: invitation.id,
      data: {
        id: invitation.id,
        organization_id: organizationId,
        invited_email: email,
        invited_by: actorUser.id,
        proposed_membership_role: validated.role,
        expires_at: expiresAt.toISOString()
      },
      correlationId
    });

    const responseData = invitation.toJSON();
    // Include the rawToken in response for local / test environments
    if (!config.isProduction) {
      responseData.invitation_token = rawToken;
    }

    return responseData;
  }

  async listInvitations(organizationId, { status, page = 1, limit = 20 } = {}) {
    const parsedPage = Math.max(1, parseInt(page, 10) || 1);
    const parsedLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const offset = (parsedPage - 1) * parsedLimit;

    const { total, invitations } = await invitationRepository.listInvitations(organizationId, {
      status,
      limit: parsedLimit,
      offset
    });

    return {
      invitations,
      pagination: {
        page: parsedPage,
        limit: parsedLimit,
        total,
        totalPages: Math.ceil(total / parsedLimit)
      }
    };
  }

  async acceptInvitation(payload, authenticatedUser, correlationId) {
    const validated = validateAcceptInvitation(payload);
    const tokenHash = hashToken(validated.token);

    const invitation = await invitationRepository.findByTokenHash(tokenHash);
    if (!invitation) {
      throw new NotFoundError('Invitation not found or invalid token');
    }

    if (invitation.status !== 'pending') {
      throw new ConflictError(`Invitation has already been ${invitation.status}`);
    }

    if (new Date() > new Date(invitation.expires_at)) {
      await invitationRepository.update(invitation.id, { status: 'expired' });
      throw new ConflictError('Invitation has expired');
    }

    // Security requirement: Authenticated user email must strictly match the invited email
    if (authenticatedUser.email.toLowerCase().trim() !== invitation.invited_email.toLowerCase().trim()) {
      throw new ForbiddenError(
        `Authenticated user email (${authenticatedUser.email}) does not match the invitation email (${invitation.invited_email})`
      );
    }

    // Managed transaction for atomic membership creation and invitation status update
    const result = await sequelize.transaction(async (t) => {
      let membership = await membershipRepository.findByOrgAndUser(
        invitation.organization_id,
        authenticatedUser.id,
        { transaction: t }
      );

      if (membership) {
        if (membership.membership_status === 'active') {
          throw new ConflictError('User is already an active member of this organization');
        }
        // Reactivate previously removed or suspended membership
        membership = await membershipRepository.update(
          membership.id,
          {
            membership_role: invitation.proposed_membership_role,
            membership_status: 'active',
            joined_at: new Date()
          },
          { transaction: t }
        );
      } else {
        membership = await membershipRepository.create(
          {
            organization_id: invitation.organization_id,
            user_id: authenticatedUser.id,
            membership_role: invitation.proposed_membership_role,
            membership_status: 'active',
            joined_at: new Date()
          },
          { transaction: t }
        );
      }

      await invitationRepository.markAccepted(invitation.id, new Date(), { transaction: t });

      await organizationPublisher.publish({
        type: ORG_EVENT_TYPES.INVITATION_ACCEPTED,
        aggregateType: 'organization_invitation',
        aggregateId: invitation.id,
        data: {
          id: invitation.id,
          organization_id: invitation.organization_id,
          invited_email: invitation.invited_email,
          user_id: authenticatedUser.id,
          accepted_at: new Date().toISOString()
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
          organization_id: invitation.organization_id,
          user_id: authenticatedUser.id,
          membership_role: invitation.proposed_membership_role,
          membership_status: 'active',
          joined_at: membership.joined_at
        },
        correlationId,
        transaction: t
      });

      return {
        organization: invitation.organization,
        membership
      };
    });

    return result;
  }

  async revokeInvitation(organizationId, invitationId, actorUser, correlationId) {
    const invitation = await invitationRepository.findById(invitationId);
    if (!invitation || invitation.organization_id !== organizationId) {
      throw new NotFoundError('Invitation not found in this organization');
    }

    if (invitation.status !== 'pending') {
      throw new BadRequestError(`Cannot revoke invitation with status '${invitation.status}'`);
    }

    const updated = await invitationRepository.markRevoked(invitationId);

    await organizationPublisher.publish({
      type: ORG_EVENT_TYPES.INVITATION_REVOKED,
      aggregateType: 'organization_invitation',
      aggregateId: invitationId,
      data: {
        id: invitationId,
        organization_id: organizationId,
        invited_email: invitation.invited_email,
        revoked_by: actorUser.id,
        revoked_at: new Date().toISOString()
      },
      correlationId
    });

    return updated;
  }
}

export const invitationService = new InvitationService();

