import { escapeHtml } from '../utils/indian-localization.js';

export class TemplateEngine {
  /**
   * Extracts required variables from a template string (e.g. `{{customer_name}}` -> `customer_name`)
   */
  static extractVariables(templateText) {
    if (!templateText || typeof templateText !== 'string') return [];
    const regex = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g;
    const vars = new Set();
    let match;
    while ((match = regex.exec(templateText)) !== null) {
      vars.add(match[1]);
    }
    return Array.from(vars);
  }

  /**
   * Validates whether all required variables are supplied
   */
  static validateVariables(templateText, variables = {}) {
    const required = this.extractVariables(templateText);
    const missing = [];

    for (const v of required) {
      if (variables[v] === undefined || variables[v] === null) {
        missing.push(v);
      }
    }

    return {
      isValid: missing.length === 0,
      missingVariables: missing,
      requiredVariables: required
    };
  }

  /**
   * Renders a template safely by substituting variables.
   * By default, values are HTML-escaped to prevent injection.
   */
  static render(templateText, variables = {}, options = { escape: true }) {
    if (!templateText) return '';

    const validation = this.validateVariables(templateText, variables);
    if (!validation.isValid) {
      throw new Error(`Missing required template variables: ${validation.missingVariables.join(', ')}`);
    }

    return templateText.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_match, varName) => {
      const val = variables[varName];
      if (val === undefined || val === null) return '';
      const strVal = String(val);
      return options.escape ? escapeHtml(strVal) : strVal;
    });
  }
}
