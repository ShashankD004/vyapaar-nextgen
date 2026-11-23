import { RuleRepository } from '../repositories/rule.repository.js';
import { RulesEngine } from '../rules/rules-engine.js';
import { CaseRepository } from '../repositories/case.repository.js';
import { PromiseRepository } from '../repositories/promise.repository.js';
import { DisputeRepository } from '../repositories/dispute.repository.js';
import { upstreamClient } from './upstream-client.service.js';
import { RULE_TYPES } from '../constants/collections.constants.js';

export class RuleService {
  static async createRule(organizationId, ruleData, user = {}) {
    const { ruleName, description, ruleType, triggerConfiguration, actionConfiguration, isEnabled = true } = ruleData;

    if (!Object.values(RULE_TYPES).includes(ruleType)) {
      const err = new Error(`Invalid rule type: "${ruleType}"`);
      err.statusCode = 400;
      err.isOperational = true;
      throw err;
    }

    return RuleRepository.createRule({
      organization_id: organizationId,
      rule_name: ruleName,
      description: description || null,
      rule_type: ruleType,
      trigger_configuration: triggerConfiguration || {},
      action_configuration: actionConfiguration || {},
      is_enabled: isEnabled,
      created_by: user.id || user.sub
    });
  }

  static async getRuleById(id, organizationId) {
    const rule = await RuleRepository.findById(id, organizationId);
    if (!rule) {
      const err = new Error('Collection rule not found');
      err.statusCode = 404;
      err.isOperational = true;
      throw err;
    }
    return rule;
  }

  static async listRules(organizationId, filters = {}) {
    return RuleRepository.listRules(organizationId, filters);
  }

  static async updateRule(id, organizationId, updateData) {
    const rule = await this.getRuleById(id, organizationId);
    return rule.update(updateData);
  }

  static async toggleRuleStatus(id, organizationId, isEnabled) {
    const rule = await this.getRuleById(id, organizationId);
    return rule.update({ is_enabled: Boolean(isEnabled) });
  }

  static async executeRule(id, organizationId, trigger = 'manual') {
    const rule = await this.getRuleById(id, organizationId);
    if (!rule.is_enabled) {
      return { skipped: true, reason: 'rule_disabled' };
    }

    const invoices = await upstreamClient.listInvoices(organizationId);
    const { cases } = await CaseRepository.listCases(organizationId, {}, { limit: 1000 });
    const { promises } = await PromiseRepository.listPromises(organizationId, {}, { limit: 1000 });
    const { disputes } = await DisputeRepository.listDisputes(organizationId, {}, { limit: 1000 });

    return RulesEngine.executeRule(rule, {
      organizationId,
      trigger,
      invoices,
      cases,
      promises,
      disputes
    });
  }

  static async listExecutions(organizationId, ruleId = null) {
    return RuleRepository.listExecutions(organizationId, ruleId);
  }
}
