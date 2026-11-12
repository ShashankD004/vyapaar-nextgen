import { ProductCategory } from './ProductCategory.js';
import { UnitOfMeasurement } from './UnitOfMeasurement.js';
import { ProductTaxCategory } from './ProductTaxCategory.js';
import { Product } from './Product.js';
import { ProductPriceHistory } from './ProductPriceHistory.js';
import { ProductActivity } from './ProductActivity.js';
import { ProductSkuSequence } from './ProductSkuSequence.js';
import { OutboxEvent } from './OutboxEvent.js';

// Self-referential category tree associations
ProductCategory.belongsTo(ProductCategory, {
  foreignKey: 'parent_id',
  as: 'parent'
});
ProductCategory.hasMany(ProductCategory, {
  foreignKey: 'parent_id',
  as: 'subcategories'
});

// Product associations
Product.belongsTo(ProductCategory, {
  foreignKey: 'category_id',
  as: 'category'
});
Product.belongsTo(ProductCategory, {
  foreignKey: 'subcategory_id',
  as: 'subcategory'
});
ProductCategory.hasMany(Product, {
  foreignKey: 'category_id',
  as: 'products'
});

Product.belongsTo(UnitOfMeasurement, {
  foreignKey: 'unit_id',
  as: 'unit'
});
UnitOfMeasurement.hasMany(Product, {
  foreignKey: 'unit_id',
  as: 'products'
});

Product.belongsTo(ProductTaxCategory, {
  foreignKey: 'tax_category_id',
  as: 'taxCategory'
});
ProductTaxCategory.hasMany(Product, {
  foreignKey: 'tax_category_id',
  as: 'products'
});

Product.hasMany(ProductPriceHistory, {
  foreignKey: 'product_id',
  as: 'priceHistory'
});
ProductPriceHistory.belongsTo(Product, {
  foreignKey: 'product_id',
  as: 'product'
});

Product.hasMany(ProductActivity, {
  foreignKey: 'product_id',
  as: 'activities'
});
ProductActivity.belongsTo(Product, {
  foreignKey: 'product_id',
  as: 'product'
});

export {
  ProductCategory,
  UnitOfMeasurement,
  ProductTaxCategory,
  Product,
  ProductPriceHistory,
  ProductActivity,
  ProductSkuSequence,
  OutboxEvent
};
