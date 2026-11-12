import { productRepository } from '../repositories/product.repository.js';

export class DuplicateDetectionService {
  /**
   * Checks for exact SKU matches, exact/similar normalized names, or shared HSN/SAC codes
   * strictly within the caller's organization.
   */
  async checkDuplicates(organizationId, { sku, name, hsnSacCode, excludeId } = {}) {
    const candidates = await productRepository.searchDuplicates(organizationId, {
      sku,
      name,
      hsnSacCode,
      excludeId
    });

    const normalizedSku = sku ? String(sku).trim().toUpperCase() : null;
    const normalizedName = name ? String(name).trim().toLowerCase() : null;
    const normalizedHsn = hsnSacCode ? String(hsnSacCode).trim() : null;

    const matches = candidates.map((product) => {
      const reasons = [];
      if (normalizedSku && product.sku === normalizedSku) {
        reasons.push('exact_sku');
      }
      if (normalizedName && product.normalized_name === normalizedName) {
        reasons.push('exact_name');
      } else if (
        normalizedName &&
        product.normalized_name &&
        (product.normalized_name.includes(normalizedName) ||
          normalizedName.includes(product.normalized_name))
      ) {
        reasons.push('similar_name');
      }
      if (normalizedHsn && product.hsn_sac_code === normalizedHsn) {
        reasons.push('same_hsn_sac');
      }

      return {
        id: product.id,
        sku: product.sku,
        name: product.name,
        product_type: product.product_type,
        hsn_sac_code: product.hsn_sac_code,
        status: product.status,
        matchReasons: reasons
      };
    });

    return {
      hasDuplicates: matches.length > 0,
      hasBlockingSkuConflict: matches.some((m) => m.matchReasons.includes('exact_sku')),
      matches
    };
  }
}

export const duplicateDetectionService = new DuplicateDetectionService();
