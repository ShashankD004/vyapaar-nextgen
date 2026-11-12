import { customerService } from '../services/customer.service.js';
import { sendSuccess } from '../utils/response.js';

export class ContactController {
  async create(req, res, next) {
    try {
      const contact = await customerService.addContact(
        req.organizationId,
        req.params.customerId,
        req.user,
        req.body,
        req.correlationId
      );
      return sendSuccess(res, contact, 201, 'Customer contact created successfully');
    } catch (err) {
      next(err);
    }
  }

  async list(req, res, next) {
    try {
      const contacts = await customerService.listContacts(
        req.organizationId,
        req.params.customerId
      );
      return sendSuccess(res, contacts, 200, 'Customer contacts retrieved successfully');
    } catch (err) {
      next(err);
    }
  }

  async getById(req, res, next) {
    try {
      const contact = await customerService.getContactById(
        req.organizationId,
        req.params.customerId,
        req.params.contactId
      );
      return sendSuccess(res, contact, 200, 'Customer contact retrieved successfully');
    } catch (err) {
      next(err);
    }
  }

  async update(req, res, next) {
    try {
      const contact = await customerService.updateContact(
        req.organizationId,
        req.params.customerId,
        req.params.contactId,
        req.user,
        req.body,
        req.correlationId
      );
      return sendSuccess(res, contact, 200, 'Customer contact updated successfully');
    } catch (err) {
      next(err);
    }
  }

  async setPrimary(req, res, next) {
    try {
      const contact = await customerService.setPrimaryContact(
        req.organizationId,
        req.params.customerId,
        req.params.contactId,
        req.user,
        req.correlationId
      );
      return sendSuccess(res, contact, 200, 'Customer primary contact updated successfully');
    } catch (err) {
      next(err);
    }
  }

  async delete(req, res, next) {
    try {
      const result = await customerService.deleteContact(
        req.organizationId,
        req.params.customerId,
        req.params.contactId,
        req.user,
        req.correlationId
      );
      return sendSuccess(res, result, 200, 'Customer contact deleted successfully');
    } catch (err) {
      next(err);
    }
  }
}

export const contactController = new ContactController();
