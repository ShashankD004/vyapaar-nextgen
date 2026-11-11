import { customerService } from '../services/customer.service.js';
import {
  createTagSchema,
  assignTagsSchema
} from '../validators/tag.validator.js';
import { sendSuccess } from '../utils/response.js';

export class TagController {
  async createTag(req, res, next) {
    try {
      const validated = createTagSchema.parse(req.body);
      const tag = await customerService.createTag(
        req.organizationId,
        validated
      );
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

  async assignTags(req, res, next) {
    try {
      const validated = assignTagsSchema.parse(req.body);
      const tags = await customerService.assignTagsToCustomer(
        req.organizationId,
        req.params.customerId,
        validated.tagIds,
        req.user.id
      );
      return sendSuccess(res, tags, 200, 'Tags assigned successfully');
    } catch (err) {
      next(err);
    }
  }

  async removeTag(req, res, next) {
    try {
      await customerService.removeTagFromCustomer(
        req.organizationId,
        req.params.customerId,
        req.params.tagId,
        req.user.id
      );
      return sendSuccess(res, { removed: true }, 200, 'Tag removed successfully');
    } catch (err) {
      next(err);
    }
  }
}

export const tagController = new TagController();
