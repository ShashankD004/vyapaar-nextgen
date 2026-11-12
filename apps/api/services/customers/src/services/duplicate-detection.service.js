import { customerRepository } from '../repositories/customer.repository.js';

export class DuplicateDetectionService {
  /**
   * Evaluates potential duplicate customers within the tenant organization.
   * Assigns confidence levels and plain-language match reasons.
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
      let matchField = null;
      let matchedValue = null;

      if (gstin && match.gstin && match.gstin.toUpperCase() === gstin.trim().toUpperCase()) {
        reasons.push('Exact GSTIN match');
        confidence = 'high';
        matchField = 'gstin';
        matchedValue = match.gstin;
      }

      if (pan && match.pan && match.pan.toUpperCase() === pan.trim().toUpperCase()) {
        reasons.push('Exact PAN match');
        if (confidence !== 'high') confidence = 'high';
        if (!matchField) {
          matchField = 'pan';
          matchedValue = match.pan;
        }
      }

      if (email && match.email && match.email.toLowerCase() === email.trim().toLowerCase()) {
        reasons.push('Exact contact email match');
        if (confidence === 'low') confidence = 'medium';
        if (!matchField) {
          matchField = 'email';
          matchedValue = match.email;
        }
      }

      if (phone && match.phone) {
        const cleanInputPhone = phone.replace(/[^0-9]/g, '');
        const cleanStoredPhone = match.phone.replace(/[^0-9]/g, '');
        if (
          cleanInputPhone &&
          cleanStoredPhone &&
          (cleanStoredPhone === cleanInputPhone ||
            cleanStoredPhone.endsWith(cleanInputPhone.slice(-10)) ||
            cleanInputPhone.endsWith(cleanStoredPhone.slice(-10)))
        ) {
          reasons.push('Matching primary phone number');
          if (confidence === 'low') confidence = 'medium';
          if (!matchField) {
            matchField = 'phone';
            matchedValue = match.phone;
          }
        }
      }

      if (customerName && match.customer_name) {
        const inputNorm = customerName.trim().toLowerCase();
        const storedNorm = match.customer_name.trim().toLowerCase();
        if (storedNorm.includes(inputNorm) || inputNorm.includes(storedNorm)) {
          reasons.push('Similar customer business name');
          if (!matchField) {
            matchField = 'customerName';
            matchedValue = match.customer_name;
          }
        }
      }

      if (reasons.length > 0) {
        matchResults.push({
          customerId: match.id,
          customerName: match.customer_name,
          customerCode: match.customer_code,
          status: match.status,
          confidence,
          reasons,
          matchField,
          matchedValue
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
