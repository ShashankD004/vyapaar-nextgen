import { membershipService } from '../services/membership.service.js';
import { sendSuccess } from '../utils/response.js';

export class MembershipController {
  async list(req, res, next) {
    try {
      const result = await membershipService.listMembers(req.organization.id, req.query);
      return sendSuccess(
        res,
        result.members,
        200,
        'Organization members retrieved successfully',
        { pagination: result.pagination }
      );
    } catch (err) {
      next(err);
    }
  }

  async getMe(req, res, next) {
    try {
      const membership = await membershipService.getMyMembership(req.organization.id, req.user.id);
      return sendSuccess(res, membership, 200, 'Current membership retrieved successfully');
    } catch (err) {
      next(err);
    }
  }

  async updateRole(req, res, next) {
    try {
      const updated = await membershipService.updateMemberRole(
        req.organization.id,
        req.params.memberId,
        req.body,
        req.membership,
        req.correlationId
      );
      return sendSuccess(res, updated, 200, 'Member role updated successfully');
    } catch (err) {
      next(err);
    }
  }

  async updateStatus(req, res, next) {
    try {
      const updated = await membershipService.updateMemberStatus(
        req.organization.id,
        req.params.memberId,
        req.body,
        req.membership,
        req.correlationId
      );
      return sendSuccess(res, updated, 200, 'Member status updated successfully');
    } catch (err) {
      next(err);
    }
  }

  async remove(req, res, next) {
    try {
      const removed = await membershipService.removeMember(
        req.organization.id,
        req.params.memberId,
        req.membership,
        req.correlationId
      );
      return sendSuccess(res, removed, 200, 'Member removed from organization successfully');
    } catch (err) {
      next(err);
    }
  }
}

export const membershipController = new MembershipController();

