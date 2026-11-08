import { membershipRepository } from '../repositories/membership.repository.js';
import { organizationPublisher, ORG_EVENT_TYPES } from '../events/organization.publisher.js';
import {
  validateUpdateMemberRole,
  validateUpdateMemberStatus
} from '../validators/membership.validator.js';
import { NotFoundError, ForbiddenError, BadRequestError } from '@vyapaar/shared';

export class MembershipService {
  async listMembers(organizationId, { status, role, page = 1, limit = 20 } = {}) {
    const parsedPage = Math.max(1, parseInt(page, 10) || 1);
    const parsedLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const offset = (parsedPage - 1) * parsedLimit;

    const { total, members } = await membershipRepository.listMembers(organizationId, {
      status,
      role,
      limit: parsedLimit,
      offset
    });

    return {
      members,
      pagination: {
        page: parsedPage,
        limit: parsedLimit,
        total,
        totalPages: Math.ceil(total / parsedLimit)
      }
    };
  }

  async getMyMembership(organizationId, userId) {
    const membership = await membershipRepository.findByOrgAndUser(organizationId, userId);
    if (!membership) {
      throw new NotFoundError('Membership record not found for this user in the specified organization');
    }
    return membership;
  }

  async updateMemberRole(organizationId, memberId, payload, actorMembership, correlationId) {
    const validated = validateUpdateMemberRole(payload);
    const newRole = validated.role;

    const targetMember = await membershipRepository.findById(memberId);
    if (!targetMember || targetMember.organization_id !== organizationId) {
      throw new NotFoundError('Member not found in this organization');
    }

    if (targetMember.membership_status !== 'active') {
      throw new BadRequestError('Cannot change role for an inactive or removed member');
    }

    const currentRole = targetMember.membership_role;
    if (currentRole === newRole) {
      return targetMember;
    }

    // Role permissions check
    if (actorMembership.membership_role === 'admin') {
      if (currentRole === 'owner') {
        throw new ForbiddenError('Admins cannot modify the role of an owner');
      }
      if (newRole === 'owner') {
        throw new ForbiddenError('Only owners can promote members to the owner role');
      }
    }

    // Owner safeguard: Cannot demote the last remaining active owner
    if (currentRole === 'owner' && newRole !== 'owner') {
      const activeOwnersCount = await membershipRepository.countActiveOwners(organizationId);
      if (activeOwnersCount <= 1) {
        throw new ForbiddenError('Cannot demote the last remaining active owner of the organization');
      }
    }

    const updated = await membershipRepository.updateRole(memberId, newRole);

    await organizationPublisher.publish({
      type: ORG_EVENT_TYPES.MEMBERSHIP_ROLE_CHANGED,
      aggregateType: 'organization_member',
      aggregateId: memberId,
      data: {
        id: memberId,
        organization_id: organizationId,
        user_id: targetMember.user_id,
        previous_role: currentRole,
        new_role: newRole,
        updated_by: actorMembership.user_id,
        updated_at: updated.updated_at
      },
      correlationId
    });

    return updated;
  }

  async updateMemberStatus(organizationId, memberId, payload, actorMembership, _correlationId) {
    const validated = validateUpdateMemberStatus(payload);
    const newStatus = validated.status;

    const targetMember = await membershipRepository.findById(memberId);
    if (!targetMember || targetMember.organization_id !== organizationId) {
      throw new NotFoundError('Member not found in this organization');
    }

    const currentStatus = targetMember.membership_status;
    if (currentStatus === newStatus) {
      return targetMember;
    }

    // Admin cannot suspend an owner
    if (actorMembership.membership_role === 'admin' && targetMember.membership_role === 'owner') {
      throw new ForbiddenError('Admins cannot change the status of an owner');
    }

    // Owner safeguard: Cannot suspend the last remaining active owner
    if (targetMember.membership_role === 'owner' && newStatus === 'suspended') {
      const activeOwnersCount = await membershipRepository.countActiveOwners(organizationId);
      if (activeOwnersCount <= 1) {
        throw new ForbiddenError('Cannot suspend the last remaining active owner of the organization');
      }
    }

    const updated = await membershipRepository.updateStatus(memberId, newStatus);
    return updated;
  }

  async removeMember(organizationId, memberId, actorMembership, correlationId) {
    const targetMember = await membershipRepository.findById(memberId);
    if (!targetMember || targetMember.organization_id !== organizationId) {
      throw new NotFoundError('Member not found in this organization');
    }

    if (targetMember.membership_status === 'removed') {
      throw new BadRequestError('Member has already been removed');
    }

    // Admin cannot remove an owner
    if (actorMembership.membership_role === 'admin' && targetMember.membership_role === 'owner') {
      throw new ForbiddenError('Admins cannot remove an owner');
    }

    // Owner safeguard: Cannot remove the last remaining active owner
    if (targetMember.membership_role === 'owner') {
      const activeOwnersCount = await membershipRepository.countActiveOwners(organizationId);
      if (activeOwnersCount <= 1) {
        throw new ForbiddenError('Cannot remove the last remaining active owner of the organization');
      }
    }

    const updated = await membershipRepository.updateStatus(memberId, 'removed');

    await organizationPublisher.publish({
      type: ORG_EVENT_TYPES.MEMBERSHIP_REMOVED,
      aggregateType: 'organization_member',
      aggregateId: memberId,
      data: {
        id: memberId,
        organization_id: organizationId,
        user_id: targetMember.user_id,
        removed_by: actorMembership.user_id,
        removed_at: new Date().toISOString()
      },
      correlationId
    });

    return updated;
  }
}

export const membershipService = new MembershipService();
