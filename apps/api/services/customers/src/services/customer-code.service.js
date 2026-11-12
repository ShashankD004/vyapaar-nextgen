import { codeSequenceRepository } from '../repositories/code-sequence.repository.js';

export class CustomerCodeService {
  /**
   * Generates next unique customer code for organization.
   * Format: CUS-000001, CUS-000002...
   */
  async generateCode(organizationId, prefix = 'CUS-', options = {}) {
    return codeSequenceRepository.getNextCustomerCode(organizationId, prefix, options);
  }
}

export const customerCodeService = new CustomerCodeService();
