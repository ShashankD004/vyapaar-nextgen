'use strict';

const DEFAULT_SYSTEM_UNITS = [
  { id: '10000000-0000-4000-8000-000000000001', code: 'PCS', name: 'Pieces', description: 'Individual countable units or pieces' },
  { id: '10000000-0000-4000-8000-000000000002', code: 'KG', name: 'Kilograms', description: 'Weight in kilograms' },
  { id: '10000000-0000-4000-8000-000000000003', code: 'G', name: 'Grams', description: 'Weight in grams' },
  { id: '10000000-0000-4000-8000-000000000004', code: 'L', name: 'Liters', description: 'Volume in liters' },
  { id: '10000000-0000-4000-8000-000000000005', code: 'ML', name: 'Milliliters', description: 'Volume in milliliters' },
  { id: '10000000-0000-4000-8000-000000000006', code: 'M', name: 'Meters', description: 'Length in meters' },
  { id: '10000000-0000-4000-8000-000000000007', code: 'SQM', name: 'Square Meters', description: 'Area in square meters' },
  { id: '10000000-0000-4000-8000-000000000008', code: 'HR', name: 'Hours', description: 'Time-based billing in hours' },
  { id: '10000000-0000-4000-8000-000000000009', code: 'DAY', name: 'Days', description: 'Time-based billing in days' },
  { id: '10000000-0000-4000-8000-000000000010', code: 'MONTH', name: 'Months', description: 'Recurring service billing per month' },
  { id: '10000000-0000-4000-8000-000000000011', code: 'BOX', name: 'Boxes', description: 'Packaged box units' },
  { id: '10000000-0000-4000-8000-000000000012', code: 'PACK', name: 'Packs', description: 'Multi-item packs' },
  { id: '10000000-0000-4000-8000-000000000013', code: 'SRV', name: 'Service Unit', description: 'Fixed-fee service engagement unit' }
];

const DEFAULT_SYSTEM_TAX_CATEGORIES = [
  { id: '20000000-0000-4000-8000-000000000001', code: 'GST_0', name: 'GST 0%', tax_rate: 0.0, tax_type: 'gst', description: 'Standard 0% GST slab' },
  { id: '20000000-0000-4000-8000-000000000002', code: 'GST_5', name: 'GST 5%', tax_rate: 5.0, tax_type: 'gst', description: 'Standard 5% GST slab' },
  { id: '20000000-0000-4000-8000-000000000003', code: 'GST_12', name: 'GST 12%', tax_rate: 12.0, tax_type: 'gst', description: 'Standard 12% GST slab' },
  { id: '20000000-0000-4000-8000-000000000004', code: 'GST_18', name: 'GST 18%', tax_rate: 18.0, tax_type: 'gst', description: 'Standard 18% GST slab' },
  { id: '20000000-0000-4000-8000-000000000005', code: 'GST_28', name: 'GST 28%', tax_rate: 28.0, tax_type: 'gst', description: 'Standard 28% GST slab' },
  { id: '20000000-0000-4000-8000-000000000006', code: 'EXEMPT', name: 'Tax Exempt', tax_rate: 0.0, tax_type: 'exempt', description: 'GST exempt goods or services' },
  { id: '20000000-0000-4000-8000-000000000007', code: 'ZERO_RATED', name: 'Zero Rated', tax_rate: 0.0, tax_type: 'zero_rated', description: 'Zero-rated supplies (exports/SEZ)' }
];

module.exports = {
  async up(queryInterface) {
    const now = new Date();
    const existingUnits = await queryInterface.sequelize.query(
      'SELECT id FROM units_of_measurement WHERE is_system = true',
      { type: queryInterface.sequelize.QueryTypes.SELECT }
    );
    const existingUnitIds = new Set(existingUnits.map((u) => u.id));
    const unitsToInsert = DEFAULT_SYSTEM_UNITS.filter((u) => !existingUnitIds.has(u.id)).map((u) => ({
      ...u,
      organization_id: null,
      is_system: true,
      status: 'active',
      created_by: null,
      created_at: now,
      updated_at: now
    }));
    if (unitsToInsert.length > 0) {
      await queryInterface.bulkInsert('units_of_measurement', unitsToInsert);
    }

    const existingTax = await queryInterface.sequelize.query(
      'SELECT id FROM product_tax_categories WHERE is_system = true',
      { type: queryInterface.sequelize.QueryTypes.SELECT }
    );
    const existingTaxIds = new Set(existingTax.map((t) => t.id));
    const taxToInsert = DEFAULT_SYSTEM_TAX_CATEGORIES.filter((t) => !existingTaxIds.has(t.id)).map((t) => ({
      ...t,
      organization_id: null,
      is_system: true,
      status: 'active',
      created_by: null,
      created_at: now,
      updated_at: now
    }));
    if (taxToInsert.length > 0) {
      await queryInterface.bulkInsert('product_tax_categories', taxToInsert);
    }
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('product_tax_categories', { is_system: true });
    await queryInterface.bulkDelete('units_of_measurement', { is_system: true });
  }
};
