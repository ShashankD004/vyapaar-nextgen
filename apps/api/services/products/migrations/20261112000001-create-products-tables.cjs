'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. product_categories table (supports nested categories & subcategories)
    await queryInterface.createTable('product_categories', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      organization_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      name: {
        type: Sequelize.STRING(150),
        allowNull: false
      },
      slug: {
        type: Sequelize.STRING(160),
        allowNull: false
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      parent_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: 'product_categories',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL'
      },
      status: {
        type: Sequelize.ENUM('active', 'archived'),
        allowNull: false,
        defaultValue: 'active'
      },
      created_by: {
        type: Sequelize.UUID,
        allowNull: true
      },
      updated_by: {
        type: Sequelize.UUID,
        allowNull: true
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      }
    });

    await queryInterface.addIndex('product_categories', ['organization_id', 'slug'], {
      unique: true,
      name: 'idx_product_categories_org_slug'
    });
    await queryInterface.addIndex('product_categories', ['organization_id', 'parent_id'], {
      name: 'idx_product_categories_org_parent'
    });

    // 2. units_of_measurement table (system units have organization_id = NULL)
    await queryInterface.createTable('units_of_measurement', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      organization_id: {
        type: Sequelize.UUID,
        allowNull: true
      },
      code: {
        type: Sequelize.STRING(20),
        allowNull: false
      },
      name: {
        type: Sequelize.STRING(100),
        allowNull: false
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      is_system: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false
      },
      status: {
        type: Sequelize.ENUM('active', 'archived'),
        allowNull: false,
        defaultValue: 'active'
      },
      created_by: {
        type: Sequelize.UUID,
        allowNull: true
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      }
    });

    await queryInterface.addIndex('units_of_measurement', ['organization_id', 'code'], {
      name: 'idx_units_org_code'
    });

    // 3. product_tax_categories table (system GST categories have organization_id = NULL)
    await queryInterface.createTable('product_tax_categories', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      organization_id: {
        type: Sequelize.UUID,
        allowNull: true
      },
      code: {
        type: Sequelize.STRING(40),
        allowNull: false
      },
      name: {
        type: Sequelize.STRING(120),
        allowNull: false
      },
      tax_rate: {
        type: Sequelize.DECIMAL(6, 2),
        allowNull: false,
        defaultValue: 0.00
      },
      tax_type: {
        type: Sequelize.ENUM('gst', 'exempt', 'zero_rated', 'custom'),
        allowNull: false,
        defaultValue: 'gst'
      },
      is_system: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false
      },
      status: {
        type: Sequelize.ENUM('active', 'archived'),
        allowNull: false,
        defaultValue: 'active'
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      created_by: {
        type: Sequelize.UUID,
        allowNull: true
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      }
    });

    await queryInterface.addIndex('product_tax_categories', ['organization_id', 'code'], {
      name: 'idx_tax_categories_org_code'
    });

    // 4. products table
    await queryInterface.createTable('products', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      organization_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      sku: {
        type: Sequelize.STRING(64),
        allowNull: false
      },
      name: {
        type: Sequelize.STRING(255),
        allowNull: false
      },
      normalized_name: {
        type: Sequelize.STRING(255),
        allowNull: false
      },
      product_type: {
        type: Sequelize.ENUM('good', 'service'),
        allowNull: false,
        defaultValue: 'good'
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      category_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: 'product_categories',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL'
      },
      subcategory_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: 'product_categories',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL'
      },
      unit_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: 'units_of_measurement',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL'
      },
      tax_category_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: {
          model: 'product_tax_categories',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL'
      },
      hsn_sac_code: {
        type: Sequelize.STRING(20),
        allowNull: true
      },
      selling_price: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: false,
        defaultValue: 0.00
      },
      purchase_cost: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: true
      },
      currency: {
        type: Sequelize.STRING(3),
        allowNull: false,
        defaultValue: 'INR'
      },
      is_tax_inclusive: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false
      },
      status: {
        type: Sequelize.ENUM('active', 'archived'),
        allowNull: false,
        defaultValue: 'active'
      },
      metadata: {
        type: Sequelize.JSON,
        allowNull: true
      },
      archived_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      archived_by: {
        type: Sequelize.UUID,
        allowNull: true
      },
      created_by: {
        type: Sequelize.UUID,
        allowNull: true
      },
      updated_by: {
        type: Sequelize.UUID,
        allowNull: true
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      }
    });

    await queryInterface.addIndex('products', ['organization_id', 'sku'], {
      unique: true,
      name: 'idx_products_org_sku'
    });
    await queryInterface.addIndex('products', ['organization_id', 'status'], {
      name: 'idx_products_org_status'
    });
    await queryInterface.addIndex('products', ['organization_id', 'product_type'], {
      name: 'idx_products_org_type'
    });
    await queryInterface.addIndex('products', ['organization_id', 'category_id'], {
      name: 'idx_products_org_category'
    });
    await queryInterface.addIndex('products', ['organization_id', 'normalized_name'], {
      name: 'idx_products_org_normalized_name'
    });
    await queryInterface.addIndex('products', ['organization_id', 'hsn_sac_code'], {
      name: 'idx_products_org_hsn_sac'
    });

    // 5. product_price_history table (immutable audit of pricing changes)
    await queryInterface.createTable('product_price_history', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      organization_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      product_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'products',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      previous_selling_price: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: true
      },
      new_selling_price: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: false
      },
      previous_purchase_cost: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: true
      },
      new_purchase_cost: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: true
      },
      currency: {
        type: Sequelize.STRING(3),
        allowNull: false,
        defaultValue: 'INR'
      },
      change_reason: {
        type: Sequelize.STRING(255),
        allowNull: true
      },
      changed_by: {
        type: Sequelize.UUID,
        allowNull: true
      },
      changed_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      }
    });

    await queryInterface.addIndex('product_price_history', ['organization_id', 'product_id', 'changed_at'], {
      name: 'idx_price_history_org_product_date'
    });

    // 6. product_activity table
    await queryInterface.createTable('product_activity', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      organization_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      product_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'products',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      activity_type: {
        type: Sequelize.STRING(60),
        allowNull: false
      },
      title: {
        type: Sequelize.STRING(255),
        allowNull: false
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      metadata: {
        type: Sequelize.JSON,
        allowNull: true
      },
      performed_by: {
        type: Sequelize.UUID,
        allowNull: true
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      }
    });

    await queryInterface.addIndex('product_activity', ['organization_id', 'product_id', 'created_at'], {
      name: 'idx_product_activity_org_prod_date'
    });

    // 7. product_sku_sequences table
    await queryInterface.createTable('product_sku_sequences', {
      organization_id: {
        type: Sequelize.UUID,
        primaryKey: true,
        allowNull: false
      },
      prefix: {
        type: Sequelize.STRING(20),
        allowNull: false,
        defaultValue: 'PRD'
      },
      last_sequence: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      }
    });

    // 8. outbox_events table (transactional outbox pattern)
    await queryInterface.createTable('outbox_events', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      event_id: {
        type: Sequelize.UUID,
        allowNull: false,
        unique: true
      },
      event_type: {
        type: Sequelize.STRING(120),
        allowNull: false
      },
      aggregate_type: {
        type: Sequelize.STRING(60),
        allowNull: false
      },
      aggregate_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      organization_id: {
        type: Sequelize.UUID,
        allowNull: false
      },
      payload: {
        type: Sequelize.JSON,
        allowNull: false
      },
      status: {
        type: Sequelize.ENUM('pending', 'published', 'failed'),
        allowNull: false,
        defaultValue: 'pending'
      },
      attempts: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0
      },
      last_error: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      published_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      }
    });

    await queryInterface.addIndex('outbox_events', ['status', 'created_at'], {
      name: 'idx_products_outbox_status_created'
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('outbox_events');
    await queryInterface.dropTable('product_sku_sequences');
    await queryInterface.dropTable('product_activity');
    await queryInterface.dropTable('product_price_history');
    await queryInterface.dropTable('products');
    await queryInterface.dropTable('product_tax_categories');
    await queryInterface.dropTable('units_of_measurement');
    await queryInterface.dropTable('product_categories');
  }
};
