import { customerRepository } from '../repositories/customer.repository.js';

export class DuplicateDetectionService {
  /**
   * Evaluates potential duplicate customers within the tenant organization.
   * Assigns confidence scores and plain-language match reasons.
   */
  async checkDuplicates(organizationId, payload, options = {}) {
    const { gstin, email, phone, pan, customerName } = payload;

    const matches = await customerRepository.findDuplicates(
      organizationId,
      { gstin, email, phone, pan, customerName },
      options
    );

    const matchResults = [];

    for (const match of matches) {
      const reasons = [];
      let confidence = 'low';

      if (gstin && match.gstin && match.gstin.toUpperCase() === gstin.trim().toUpperCase()) {
        reasons.push('Exact GSTIN match');
        confidence = 'high';
      }

      if (pan && match.pan && match.pan.toUpperCase() === pan.trim().toUpperCase()) {
        reasons.push('Exact PAN match');
        if (confidence !== 'high') confidence = 'high';
      }

      if (email && match.email && match.email.toLowerCase() === email.trim().toLowerCase()) {
        reasons.push('Exact contact email match');
        if (confidence === 'low') confidence = 'medium';
      }

      if (phone && match.phone && match.phone.replace(/[^0-9]/g, '') === phone.replace(/[^0-9]/g, '')) {
        reasons.push('Matching primary phone number');
        if (confidence === 'low') confidence = 'medium';
      }

      if (
        customerName &&
        match.customer_name &&
        match.customer_name.toLowerCase().includes(customerName.trim().toLowerCase())
      ) {
        reasons.push('Similar customer business name');
      }

      if (reasons.length > 0) {
        matchResults.push({
          customerId: match.id,
          customerName: match.customer_name,
          customerCode: match.customer_code,
          status: match.status,
          confidence,
          reasons
        });
      }
    }

    return {
      hasDuplicates: matchResults.length > 0,
      matches: matchResults
    };
  }
}

export const duplicateDetectionService = new DuplicateDetectionService();
