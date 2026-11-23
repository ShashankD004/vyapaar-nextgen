import { CommunicationService } from '../services/communication.service.js';
import { DeliveryService } from '../services/delivery.service.js';
import { DeliveryAttemptRepository } from '../repositories/delivery-attempt.repository.js';
import { ActivityRepository } from '../repositories/activity.repository.js';
import { SEND_MESSAGE_SCHEMA } from '../validators/communications.validator.js';
import { NotFoundError } from '@vyapaar/shared';

export class MessageController {
  static async sendMessage(req, res, next) {
    try {
      const parsed = SEND_MESSAGE_SCHEMA.parse(req.body);
      const idempotencyKey = req.headers['idempotency-key'] || parsed.idempotencyKey || null;
      const correlationId = req.headers['x-correlation-id'] || null;

      const message = await CommunicationService.sendCommunication(req.organizationId, {
        ...parsed,
        idempotencyKey,
        correlationId,
        userId: req.user?.id
      });

      return res.status(201).json({
        success: true,
        data: message
      });
    } catch (err) {
      next(err);
    }
  }

  static async listMessages(req, res, next) {
    try {
      const { channel, customerId, status, communicationType, search, page, limit, sortBy, sortOrder } = req.query;

      const result = await CommunicationService.listMessages(
        req.organizationId,
        { channel, customerId, status, communicationType, search },
        { page: Number(page) || 1, limit: Number(limit) || 20, sortBy, sortOrder }
      );

      return res.status(200).json({
        success: true,
        data: result.rows,
        pagination: {
          total: result.count,
          page: Number(page) || 1,
          limit: Number(limit) || 20,
          totalPages: Math.ceil(result.count / (Number(limit) || 20))
        }
      });
    } catch (err) {
      next(err);
    }
  }

  static async getMessage(req, res, next) {
    try {
      const message = await CommunicationService.getMessage(req.params.id, req.organizationId);
      if (!message) {
        throw new NotFoundError(`Communication ${req.params.id} not found`);
      }

      return res.status(200).json({
        success: true,
        data: message
      });
    } catch (err) {
      next(err);
    }
  }

  static async cancelMessage(req, res, next) {
    try {
      const reason = req.body.reason || 'Cancelled by user';
      const updated = await DeliveryService.cancelMessage(req.params.id, req.organizationId, reason);

      return res.status(200).json({
        success: true,
        message: 'Communication cancelled successfully',
        data: updated
      });
    } catch (err) {
      next(err);
    }
  }

  static async retryMessage(req, res, next) {
    try {
      const updated = await DeliveryService.retryMessage(req.params.id, req.organizationId);

      return res.status(200).json({
        success: true,
        message: 'Communication retry queued',
        data: updated
      });
    } catch (err) {
      next(err);
    }
  }

  static async getMessageAttempts(req, res, next) {
    try {
      const attempts = await DeliveryAttemptRepository.listByCommunication(req.params.id, req.organizationId);
      return res.status(200).json({
        success: true,
        data: attempts
      });
    } catch (err) {
      next(err);
    }
  }

  static async getCustomerHistory(req, res, next) {
    try {
      const activities = await ActivityRepository.listByCustomer(req.params.customerId, req.organizationId);
      return res.status(200).json({
        success: true,
        data: activities
      });
    } catch (err) {
      next(err);
    }
  }
}
