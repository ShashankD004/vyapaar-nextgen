import { ConflictError } from '@vyapaar/shared';
import { skuSequenceRepository } from '../repositories/sku-sequence.repository.js';
import { productRepository } from '../repositories/product.repository.js';

export class SkuService {
  /**
   * Resolves a product SKU: validates uniqueness if explicitly provided,
   * or generates the next atomic tenant-scoped sequence SKU (e.g. PRD-000001).
   */
  async resolveSku(organizationId, explicitSku, options = {}) {
    const { transaction } = options;

    if (explicitSku) {
      const normalized = String(explicitSku).trim().toUpperCase();
      const existing = await productRepository.findBySkuAndOrg(normalized, organizationId, {
        transaction
      });
      if (existing) {
        throw new ConflictError(`A product with SKU '${normalized}' already exists in this organization`);
      }
      return normalized;
    }

    // Generate next sequence SKU and guard against collision with manually chosen PRDs
    let candidate = await skuSequenceRepository.getNextSku(organizationId, 'PRD', { transaction });
    while (await productRepository.findBySkuAndOrg(candidate, organizationId, { transaction })) {
      candidate = await skuSequenceRepository.getNextSku(organizationId, 'PRD', { transaction });
    }
    return candidate;
  }
}

export const skuService = new SkuService();
