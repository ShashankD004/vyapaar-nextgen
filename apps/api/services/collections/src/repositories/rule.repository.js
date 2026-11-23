import { CollectionRule, CollectionRuleExecution } from '../models/index.js';

export class RuleRepository {
  static async createRule(ruleData, options = {}) {
    return CollectionRule.create(ruleData, options);
  }

  static async findById(id, organizationId, options = {}) {
    return CollectionRule.findOne({
      where: { id, organization_id: organizationId },
      ...options
    });
  }

  static async listRules(organizationId, filters = {}) {
    const where = { organization_id: organizationId };
    if (filters.ruleType) where.rule_type = filters.ruleType;
    if (typeof filters.isEnabled === 'boolean') where.is_enabled = filters.isEnabled;

    return CollectionRule.findAll({
      where,
      order: [['created_at', 'ASC']]
    });
  }

  static async updateRule(id, organizationId, updateData, options = {}) {
    const rule = await this.findById(id, organizationId, options);
    if (!rule) return null;
    return rule.update(updateData, options);
  }

  static async recordExecution(executionData, options = {}) {
    return CollectionRuleExecution.create(executionData, options);
  }

  static async listExecutions(organizationId, ruleId = null, limit = 50) {
    const where = { organization_id: organizationId };
    if (ruleId) where.rule_id = ruleId;

    return CollectionRuleExecution.findAll({
      where,
      limit,
      order: [['executed_at', 'DESC']]
    });
  }
}
