import {
  DEFAULT_SYSTEM_UNITS,
  DEFAULT_SYSTEM_TAX_CATEGORIES
} from '../constants/product.constants.js';
import { UnitOfMeasurement } from '../models/UnitOfMeasurement.js';
import { ProductTaxCategory } from '../models/ProductTaxCategory.js';

/**
 * Idempotently seeds global system units of measurement and GST tax categories.
 * Works identically on PostgreSQL and SQLite test databases.
 */
export async function seedSystemDefaults() {
  for (const unit of DEFAULT_SYSTEM_UNITS) {
    const existing = await UnitOfMeasurement.findByPk(unit.id);
    if (!existing) {
      await UnitOfMeasurement.create({
        id: unit.id,
        organization_id: null,
        code: unit.code,
        name: unit.name,
        description: unit.description,
        is_system: true,
        status: 'active',
        created_by: null
      });
    }
  }

  for (const taxCat of DEFAULT_SYSTEM_TAX_CATEGORIES) {
    const existing = await ProductTaxCategory.findByPk(taxCat.id);
    if (!existing) {
      await ProductTaxCategory.create({
        id: taxCat.id,
        organization_id: null,
        code: taxCat.code,
        name: taxCat.name,
        tax_rate: taxCat.tax_rate,
        tax_type: taxCat.tax_type,
        description: taxCat.description,
        is_system: true,
        status: 'active',
        created_by: null
      });
    }
  }
}
