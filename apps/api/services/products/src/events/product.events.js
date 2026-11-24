export const PRODUCT_EVENT_TYPES = Object.freeze({
  PRODUCT_CREATED: 'vyapaar.product.created',
  PRODUCT_UPDATED: 'vyapaar.product.updated',
  PRODUCT_PRICE_CHANGED: 'vyapaar.product.price_changed',
  PRODUCT_ARCHIVED: 'vyapaar.product.archived',
  PRODUCT_RESTORED: 'vyapaar.product.restored',
  PRODUCT_CATEGORY_CREATED: 'vyapaar.product.category.created',
  PRODUCT_CATEGORY_UPDATED: 'vyapaar.product.category.updated',
  PRODUCT_CATEGORY_DELETED: 'vyapaar.product.category.deleted',
  PRODUCT_TAX_CATEGORY_UPDATED: 'vyapaar.product.tax_category.updated',
  PRODUCT_IMPORT_COMPLETED: 'vyapaar.product.import.completed',
  PRODUCT_EXPORTED: 'vyapaar.product.exported'
});

export const PRODUCT_ROUTING_KEYS = Object.freeze({
  [PRODUCT_EVENT_TYPES.PRODUCT_CREATED]: 'product.created.v1',
  [PRODUCT_EVENT_TYPES.PRODUCT_UPDATED]: 'product.updated.v1',
  [PRODUCT_EVENT_TYPES.PRODUCT_PRICE_CHANGED]: 'product.price_changed.v1',
  [PRODUCT_EVENT_TYPES.PRODUCT_ARCHIVED]: 'product.archived.v1',
  [PRODUCT_EVENT_TYPES.PRODUCT_RESTORED]: 'product.restored.v1',
  [PRODUCT_EVENT_TYPES.PRODUCT_CATEGORY_CREATED]: 'product.category.created.v1',
  [PRODUCT_EVENT_TYPES.PRODUCT_CATEGORY_UPDATED]: 'product.category.updated.v1',
  [PRODUCT_EVENT_TYPES.PRODUCT_CATEGORY_DELETED]: 'product.category.deleted.v1',
  [PRODUCT_EVENT_TYPES.PRODUCT_TAX_CATEGORY_UPDATED]: 'product.tax_category.updated.v1',
  [PRODUCT_EVENT_TYPES.PRODUCT_IMPORT_COMPLETED]: 'product.import.completed.v1',
  [PRODUCT_EVENT_TYPES.PRODUCT_EXPORTED]: 'product.exported.v1'
});
