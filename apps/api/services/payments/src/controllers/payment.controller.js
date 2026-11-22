import { paymentService } from '../services/payment.service.js';
import { paymentRepository } from '../repositories/payment.repository.js';
import { allocationRepository } from '../repositories/allocation.repository.js';
import {
  recordPaymentSchema,
  allocatePaymentSchema,
  reverseAllocationSchema,
  reversePaymentSchema,
  refundPaymentSchema,
  paymentQuerySchema
} from '../validators/payment.validator.js';
import { BadRequestError } from '@vyapaar/shared';

export class PaymentController {
  async recordPayment(req, res, next) {
    try {
      const parseResult = recordPaymentSchema.safeParse(req.body);
      if (!parseResult.success) {
        throw new BadRequestError('Validation failed', parseResult.error.format());
      }

      const idempotencyKey = req.headers['idempotency-key'] || req.headers['x-idempotency-key'];
      const payment = await paymentService.recordPayment({
        organizationId: req.organizationId,
        userId: req.user.id,
        payload: parseResult.data,
        idempotencyKey,
        token: req.headers.authorization
      });

      return res.status(201).json({
        success: true,
        data: payment,
        correlationId: req.correlationId
      });
    } catch (err) {
      return next(err);
    }
  }

  async listPayments(req, res, next) {
    try {
      const parseResult = paymentQuerySchema.safeParse(req.query);
      if (!parseResult.success) {
        throw new BadRequestError('Invalid query parameters', parseResult.error.format());
      }

      const { page, limit, ...filters } = parseResult.data;
      const result = await paymentRepository.findAll(req.organizationId, filters, { page, limit });

      return res.status(200).json({
        success: true,
        data: result.payments,
        meta: {
          total: result.total,
          page: result.page,
          limit: result.limit,
          totalPages: result.totalPages
        },
        correlationId: req.correlationId
      });
    } catch (err) {
      return next(err);
    }
  }

  async getDashboardSummary(req, res, next) {
    try {
      const stats = await paymentRepository.getDashboardStats(req.organizationId);
      return res.status(200).json({
        success: true,
        data: stats,
        correlationId: req.correlationId
      });
    } catch (err) {
      return next(err);
    }
  }

  async listUnallocated(req, res, next) {
    try {
      const parseResult = paymentQuerySchema.safeParse(req.query);
      if (!parseResult.success) {
        throw new BadRequestError('Invalid query parameters', parseResult.error.format());
      }

      const { page, limit, ...filters } = parseResult.data;
      const result = await paymentRepository.findUnallocated(req.organizationId, filters, { page, limit });

      return res.status(200).json({
        success: true,
        data: result.payments,
        meta: {
          total: result.total,
          page: result.page,
          limit: result.limit,
          totalPages: result.totalPages
        },
        correlationId: req.correlationId
      });
    } catch (err) {
      return next(err);
    }
  }

  async getPaymentById(req, res, next) {
    try {
      const payment = await paymentRepository.findById(req.params.id, req.organizationId);
      if (!payment) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Payment not found',
            statusCode: 404,
            correlationId: req.correlationId
          }
        });
      }

      return res.status(200).json({
        success: true,
        data: payment,
        correlationId: req.correlationId
      });
    } catch (err) {
      return next(err);
    }
  }

  async getPaymentReceipt(req, res, next) {
    try {
      const receipt = await paymentService.generateReceipt(req.params.id, req.organizationId);
      return res.status(200).json({
        success: true,
        data: receipt,
        correlationId: req.correlationId
      });
    } catch (err) {
      return next(err);
    }
  }

  async getPaymentAllocations(req, res, next) {
    try {
      const allocations = await allocationRepository.findByPaymentId(req.params.id, req.organizationId);
      return res.status(200).json({
        success: true,
        data: allocations,
        correlationId: req.correlationId
      });
    } catch (err) {
      return next(err);
    }
  }

  async allocatePayment(req, res, next) {
    try {
      const parseResult = allocatePaymentSchema.safeParse(req.body);
      if (!parseResult.success) {
        throw new BadRequestError('Validation failed', parseResult.error.format());
      }

      const updatedPayment = await paymentService.allocatePayment({
        organizationId: req.organizationId,
        userId: req.user.id,
        paymentId: req.params.id,
        allocations: parseResult.data.allocations,
        token: req.headers.authorization
      });

      return res.status(200).json({
        success: true,
        data: updatedPayment,
        correlationId: req.correlationId
      });
    } catch (err) {
      return next(err);
    }
  }

  async reverseAllocation(req, res, next) {
    try {
      const parseResult = reverseAllocationSchema.safeParse(req.body);
      if (!parseResult.success) {
        throw new BadRequestError('Validation failed', parseResult.error.format());
      }

      const result = await paymentService.reverseAllocation({
        organizationId: req.organizationId,
        userId: req.user.id,
        allocationId: req.params.id,
        reason: parseResult.data.reason
      });

      return res.status(200).json({
        success: true,
        data: result,
        correlationId: req.correlationId
      });
    } catch (err) {
      return next(err);
    }
  }

  async reversePayment(req, res, next) {
    try {
      const parseResult = reversePaymentSchema.safeParse(req.body);
      if (!parseResult.success) {
        throw new BadRequestError('Validation failed', parseResult.error.format());
      }

      const updatedPayment = await paymentService.reversePayment({
        organizationId: req.organizationId,
        userId: req.user.id,
        paymentId: req.params.id,
        reason: parseResult.data.reason,
        externalReference: parseResult.data.externalReference
      });

      return res.status(200).json({
        success: true,
        data: updatedPayment,
        correlationId: req.correlationId
      });
    } catch (err) {
      return next(err);
    }
  }

  async refundPayment(req, res, next) {
    try {
      const parseResult = refundPaymentSchema.safeParse(req.body);
      if (!parseResult.success) {
        throw new BadRequestError('Validation failed', parseResult.error.format());
      }

      const result = await paymentService.recordRefund({
        organizationId: req.organizationId,
        userId: req.user.id,
        paymentId: req.params.id,
        amount: parseResult.data.amount,
        reason: parseResult.data.reason
      });

      return res.status(200).json({
        success: true,
        data: result,
        correlationId: req.correlationId
      });
    } catch (err) {
      return next(err);
    }
  }

  async getCustomerPaymentHistory(req, res, next) {
    try {
      const parseResult = paymentQuerySchema.safeParse(req.query);
      const { page, limit } = parseResult.success ? parseResult.data : { page: 1, limit: 20 };
      const result = await paymentRepository.findByCustomerId(
        req.params.customerId,
        req.organizationId,
        { page, limit }
      );

      return res.status(200).json({
        success: true,
        data: result.payments,
        meta: {
          total: result.total,
          page: result.page,
          limit: result.limit,
          totalPages: result.totalPages
        },
        correlationId: req.correlationId
      });
    } catch (err) {
      return next(err);
    }
  }

  async getInvoicePaymentHistory(req, res, next) {
    try {
      const allocations = await allocationRepository.findByInvoiceId(
        req.params.invoiceId,
        req.organizationId
      );

      return res.status(200).json({
        success: true,
        data: allocations,
        correlationId: req.correlationId
      });
    } catch (err) {
      return next(err);
    }
  }
}

export const paymentController = new PaymentController();
