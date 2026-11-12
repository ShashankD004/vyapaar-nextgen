import { customerService } from '../services/customer.service.js';
import { sendSuccess } from '../utils/response.js';

export class TagController {
  async createTag(req, res, next) {
    try {
      const tag = await customerService.createTag(req.organizationId, req.body);
      return sendSuccess(res, tag, 201, 'Tag created successfully');
    } catch (err) {
      next(err);
    }
  }

  async listTags(req, res, next) {
    try {
      const tags = await customerService.listTags(req.organizationId);
      return sendSuccess(res, tags, 200, 'Tags retrieved successfully');
    } catch (err) {
      next(err);
    }
  }

  async updateTag(req, res, next) {
    try {
      const tag = await customerService.updateTag(
        req.organizationId,
        req.params.tagId,
        req.body
      );
      return sendSuccess(res, tag, 200, 'Tag updated successfully');
    } catch (err) {
      next(err);
    }
  }

  async deleteTag(req, res, next) {
    try {
      const result = await customerService.deleteTag(
        req.organizationId,
        req.params.tagId
      );
      return sendSuccess(res, result, 200, 'Tag deleted successfully');
    } catch (err) {
      next(err);
    }
  }

  async assignTags(req, res, next) {
    try {
      const assignments = await customerService.assignTagsToCustomer(
        req.organizationId,
        req.params.customerId,
        req.body,
        req.user,
        req.correlationId
      );
      return sendSuccess(res, assignments, 200, 'Tags assigned successfully');
    } catch (err) {
      next(err);
    }
  }

  async removeTag(req, res, next) {
    try {
      const result = await customerService.removeTagFromCustomer(
        req.organizationId,
        req.params.customerId,
        req.params.tagId,
        req.user,
        req.correlationId
      );
      return sendSuccess(res, result, 200, 'Tag removed successfully');
    } catch (err) {
      next(err);
    }
  }
}

export const tagController = new TagController();
