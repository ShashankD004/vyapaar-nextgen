export const PRODUCT_TYPES = Object.freeze({
  GOOD: 'good',
  SERVICE: 'service'
});

export const PRODUCT_STATUSES = Object.freeze({
  ACTIVE: 'active',
  ARCHIVED: 'archived'
});

export const CATEGORY_STATUSES = Object.freeze({
  ACTIVE: 'active',
  ARCHIVED: 'archived'
});

export const TAX_TYPES = Object.freeze({
  GST: 'gst',
  EXEMPT: 'exempt',
  ZERO_RATED: 'zero_rated',
  CUSTOM: 'custom'
});

export const ACTIVITY_TYPES = Object.freeze({
  PRODUCT_CREATED: 'product.created',
  PRODUCT_UPDATED: 'product.updated',
  PRODUCT_PRICE_CHANGED: 'product.price_changed',
  PRODUCT_ARCHIVED: 'product.archived',
  PRODUCT_RESTORED: 'product.restored',
  PRODUCT_CATEGORY_CHANGED: 'product.category_changed',
  PRODUCT_IMPORT_COMPLETED: 'product.import_completed'
});

export const IMPORT_STRATEGIES = Object.freeze({
  REJECT_DUPLICATES: 'reject_duplicates',
  SKIP_EXISTING: 'skip_existing',
  UPDATE_EXISTING: 'update_existing'
});

export const DEFAULT_SYSTEM_UNITS = Object.freeze([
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
]);

export const DEFAULT_SYSTEM_TAX_CATEGORIES = Object.freeze([
  { id: '20000000-0000-4000-8000-000000000001', code: 'GST_0', name: 'GST 0%', tax_rate: '0.00', tax_type: 'gst', description: 'Standard 0% GST slab' },
  { id: '20000000-0000-4000-8000-000000000002', code: 'GST_5', name: 'GST 5%', tax_rate: '5.00', tax_type: 'gst', description: 'Standard 5% GST slab' },
  { id: '20000000-0000-4000-8000-000000000003', code: 'GST_12', name: 'GST 12%', tax_rate: '12.00', tax_type: 'gst', description: 'Standard 12% GST slab' },
  { id: '20000000-0000-4000-8000-000000000004', code: 'GST_18', name: 'GST 18%', tax_rate: '18.00', tax_type: 'gst', description: 'Standard 18% GST slab' },
  { id: '20000000-0000-4000-8000-000000000005', code: 'GST_28', name: 'GST 28%', tax_rate: '28.00', tax_type: 'gst', description: 'Standard 28% GST slab' },
  { id: '20000000-0000-4000-8000-000000000006', code: 'EXEMPT', name: 'Tax Exempt', tax_rate: '0.00', tax_type: 'exempt', description: 'GST exempt goods or services' },
  { id: '20000000-0000-4000-8000-000000000007', code: 'ZERO_RATED', name: 'Zero Rated', tax_rate: '0.00', tax_type: 'zero_rated', description: 'Zero-rated supplies (exports/SEZ)' }
]);
