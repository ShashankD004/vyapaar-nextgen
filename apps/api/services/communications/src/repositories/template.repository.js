import { CommunicationTemplate } from '../models/CommunicationTemplate.js';
import { Op } from 'sequelize';

export class TemplateRepository {
  static async create(data, options = {}) {
    return CommunicationTemplate.create(data, options);
  }

  static async findById(id, organizationId, options = {}) {
    return CommunicationTemplate.findOne({
      where: { id, organization_id: organizationId },
      ...options
    });
  }

  static async findByCode(organizationId, templateCode, language = 'en', options = {}) {
    return CommunicationTemplate.findOne({
      where: {
        organization_id: organizationId,
        template_code: templateCode,
        language,
        template_status: 'active'
      },
      order: [['version', 'DESC']],
      ...options
    });
  }

  static async list(organizationId, filters = {}, pagination = {}) {
    const where = { organization_id: organizationId };

    if (filters.channel) where.channel = filters.channel;
    if (filters.purpose) where.purpose = filters.purpose;
    if (filters.language) where.language = filters.language;
    if (filters.status) where.template_status = filters.status;
    if (filters.search) {
      where[Op.or] = [
        { template_name: { [Op.like]: `%${filters.search}%` } },
        { template_code: { [Op.like]: `%${filters.search}%` } }
      ];
    }

    const { page = 1, limit = 20, sortBy = 'created_at', sortOrder = 'DESC' } = pagination;
    const offset = (page - 1) * limit;

    return CommunicationTemplate.findAndCountAll({
      where,
      limit,
      offset,
      order: [[sortBy, sortOrder]]
    });
  }

  static async update(id, organizationId, updates, options = {}) {
    const template = await this.findById(id, organizationId, options);
    if (!template) return null;
    return template.update(updates, options);
  }
}
