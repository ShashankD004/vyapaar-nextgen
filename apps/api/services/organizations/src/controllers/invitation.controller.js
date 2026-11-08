import { invitationService } from '../services/invitation.service.js';
import { sendSuccess } from '../utils/response.js';

export class InvitationController {
  async create(req, res, next) {
    try {
      const invitation = await invitationService.createInvitation(
        req.organization.id,
        req.user,
        req.body,
        req.correlationId
      );
      return sendSuccess(res, invitation, 201, 'Invitation issued successfully');
    } catch (err) {
      next(err);
    }
  }

  async list(req, res, next) {
    try {
      const result = await invitationService.listInvitations(req.organization.id, req.query);
      return sendSuccess(
        res,
        result.invitations,
        200,
        'Invitations retrieved successfully',
        { pagination: result.pagination }
      );
    } catch (err) {
      next(err);
    }
  }

  async accept(req, res, next) {
    try {
      const result = await invitationService.acceptInvitation(
        req.body,
        req.user,
        req.correlationId
      );
      return sendSuccess(res, result, 200, 'Invitation accepted and joined organization successfully');
    } catch (err) {
      next(err);
    }
  }

  async revoke(req, res, next) {
    try {
      const revoked = await invitationService.revokeInvitation(
        req.organization.id,
        req.params.invitationId,
        req.user,
        req.correlationId
      );
      return sendSuccess(res, revoked, 200, 'Invitation revoked successfully');
    } catch (err) {
      next(err);
    }
  }
}

export const invitationController = new InvitationController();

