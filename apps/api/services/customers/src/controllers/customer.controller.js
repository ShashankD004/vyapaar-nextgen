import { customerService } from '../services/customer.service.js';
import {
  createCustomerSchema,
  updateCustomerSchema,
  updateCreditTermsSchema,
  checkDuplicatesSchema,
  bulkCreateCustomersSchema,
  listCustomersQuerySchema
} from '../validators/customer.validator.js';
import { createNoteSchema } from '../validators/note.validator.js';
import { sendSuccess } from '../utils/response.js';

export class CustomerController {
  async create(req, res, next) {
    try {
      const validated = createCustomerSchema.parse(req.body);
      const customer = await customerService.createCustomer(
        req.organizationId,
        validated,
        req.user.id
      );
      return sendSuccess(res, customer, 201, 'Customer created successfully');
    } catch (err) {
      next(err);
    }
  }

  async list(req, res, next) {
    try {
      const query = listCustomersQuerySchema.parse(req.query);
      const result = await customerService.listCustomers(req.organizationId, query);
      return sendSuccess(res, result.customers, 200, 'Customers retrieved successfully', result.meta);
    } catch (err) {
      next(err);
    }
  }

  async getById(req, res, next) {
    try {
      const customer = await customerService.getCustomerById(
        req.organizationId,
        req.params.id
      );
      return sendSuccess(res, customer, 200, 'Customer retrieved successfully');
    } catch (err) {
      next(err);
    }
  }

  async update(req, res, next) {
    try {
      const validated = updateCustomerSchema.parse(req.body);
      const customer = await customerService.updateCustomer(
        req.organizationId,
        req.params.id,
        validated,
        req.user.id
      );
      return sendSuccess(res, customer, 200, 'Customer updated successfully');
    } catch (err) {
      next(err);
    }
  }

  async archive(req, res, next) {
    try {
      const { reason } = req.body || {};
      const customer = await customerService.archiveCustomer(
        req.organizationId,
        req.params.id,
        reason,
        req.user.id
      );
      return sendSuccess(res, customer, 200, 'Customer archived successfully');
    } catch (err) {
      next(err);
    }
  }

  async restore(req, res, next) {
    try {
      const customer = await customerService.restoreCustomer(
        req.organizationId,
        req.params.id,
        req.user.id
      );
      return sendSuccess(res, customer, 200, 'Customer restored successfully');
    } catch (err) {
      next(err);
    }
  }

  async getCreditTerms(req, res, next) {
    try {
      const terms = await customerService.getCreditTerms(
        req.organizationId,
        req.params.id
      );
      return sendSuccess(res, terms, 200, 'Customer credit terms retrieved successfully');
    } catch (err) {
      next(err);
    }
  }

  async updateCreditTerms(req, res, next) {
    try {
      const validated = updateCreditTermsSchema.parse(req.body);
      const terms = await customerService.updateCreditTerms(
        req.organizationId,
        req.params.id,
        validated,
        req.user.id
      );
      return sendSuccess(res, terms, 200, 'Customer credit terms updated successfully');
    } catch (err) {
      next(err);
    }
  }

  async checkDuplicates(req, res, next) {
    try {
      const validated = checkDuplicatesSchema.parse(req.body);
      const report = await customerService.checkDuplicates(
        req.organizationId,
        validated
      );
      return sendSuccess(res, report, 200, 'Duplicate check completed successfully');
    } catch (err) {
      next(err);
    }
  }

  async bulkCreate(req, res, next) {
    try {
      const validated = bulkCreateCustomersSchema.parse(req.body);
      const result = await customerService.bulkCreateCustomers(
        req.organizationId,
        validated.customers,
        req.user.id
      );
      return sendSuccess(res, result, 200, 'Bulk customer processing complete');
    } catch (err) {
      next(err);
    }
  }

  async getDashboardStats(req, res, next) {
    try {
      const stats = await customerService.getDashboardStats(req.organizationId);
      return sendSuccess(res, stats, 200, 'Customer dashboard statistics retrieved successfully');
    } catch (err) {
      next(err);
    }
  }

  async addNote(req, res, next) {
    try {
      const validated = createNoteSchema.parse(req.body);
      const note = await customerService.addNote(
        req.organizationId,
        req.params.id,
        validated,
        req.user.id
      );
      return sendSuccess(res, note, 201, 'Customer note added successfully');
    } catch (err) {
      next(err);
    }
  }

  async listNotes(req, res, next) {
    try {
      const notes = await customerService.listNotes(
        req.organizationId,
        req.params.id
      );
      return sendSuccess(res, notes, 200, 'Customer notes retrieved successfully');
    } catch (err) {
      next(err);
    }
  }

  async getActivityTimeline(req, res, next) {
    try {
      const { limit, offset } = req.query;
      const timeline = await customerService.getActivityTimeline(
        req.organizationId,
        req.params.id,
        { limit: limit ? Number(limit) : 50, offset: offset ? Number(offset) : 0 }
      );
      return sendSuccess(res, timeline.activities, 200, 'Customer activity timeline retrieved successfully', timeline.meta);
    } catch (err) {
      next(err);
    }
  }
}

export const customerController = new CustomerController();
