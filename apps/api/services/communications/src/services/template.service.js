import { TemplateRepository } from '../repositories/template.repository.js';
import { DEFAULT_TEMPLATES } from '../templates/default-templates.js';
import { TemplateEngine } from '../templates/template-engine.js';
import { BadRequestError, NotFoundError } from '@vyapaar/shared';

export class TemplateService {
  /**
   * Initializes default system templates for a new or existing organization
   */
  static async seedDefaultTemplates(organizationId) {
    const seeded = [];
    for (const tpl of DEFAULT_TEMPLATES) {
      const existing = await TemplateRepository.findByCode(organizationId, tpl.template_code, tpl.language);
      if (!existing) {
        const created = await TemplateRepository.create({
          organization_id: organizationId,
          ...tpl,
          version: 1,
          template_status: 'active'
        });
        seeded.push(created);
      }
    }
    return seeded;
  }

  static async createTemplate(organizationId, data, userId = null) {
    const existing = await TemplateRepository.findByCode(organizationId, data.template_code, data.language || 'en');
    let version = 1;
    if (existing) {
      version = existing.version + 1;
    }

    const requiredVars = TemplateEngine.extractVariables(data.body_template);
    if (data.subject_template) {
      requiredVars.push(...TemplateEngine.extractVariables(data.subject_template));
    }

    return TemplateRepository.create({
      organization_id: organizationId,
      template_name: data.template_name,
      template_code: data.template_code,
      channel: data.channel,
      purpose: data.purpose,
      subject_template: data.subject_template || null,
      body_template: data.body_template,
      language: data.language || 'en',
      template_status: data.template_status || 'active',
      provider_template_id: data.provider_template_id || null,
      required_variables: Array.from(new Set(requiredVars)),
      version,
      created_by: userId
    });
  }

  static async updateTemplate(id, organizationId, updates) {
    const template = await TemplateRepository.findById(id, organizationId);
    if (!template) {
      throw new NotFoundError(`Communication template ${id} not found`);
    }

    if (updates.body_template || updates.subject_template) {
      const bodyTpl = updates.body_template !== undefined ? updates.body_template : template.body_template;
      const subjTpl = updates.subject_template !== undefined ? updates.subject_template : template.subject_template;

      const vars = TemplateEngine.extractVariables(bodyTpl);
      if (subjTpl) {
        vars.push(...TemplateEngine.extractVariables(subjTpl));
      }
      updates.required_variables = Array.from(new Set(vars));
    }

    return template.update(updates);
  }

  static async getTemplate(id, organizationId) {
    const template = await TemplateRepository.findById(id, organizationId);
    if (!template) {
      throw new NotFoundError(`Communication template ${id} not found`);
    }
    return template;
  }

  static async listTemplates(organizationId, filters, pagination) {
    return TemplateRepository.list(organizationId, filters, pagination);
  }

  static async renderPreview(id, organizationId, variables = {}) {
    const template = await this.getTemplate(id, organizationId);

    const validation = TemplateEngine.validateVariables(template.body_template, variables);
    if (!validation.isValid) {
      throw new BadRequestError(`Missing variables: ${validation.missingVariables.join(', ')}`);
    }

    const renderedBody = TemplateEngine.render(template.body_template, variables, { escape: false });
    const renderedSubject = template.subject_template
      ? TemplateEngine.render(template.subject_template, variables, { escape: false })
      : null;

    return {
      templateId: template.id,
      templateCode: template.template_code,
      channel: template.channel,
      language: template.language,
      subject: renderedSubject,
      body: renderedBody
    };
  }
}
