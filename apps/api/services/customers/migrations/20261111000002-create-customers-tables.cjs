'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. customers table
    await queryInterface.createTable('customers', {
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
      customer_code: {
        type: Sequelize.STRING(50),
        allowNull: false
      },
      customer_name: {
        type: Sequelize.STRING(255),
        allowNull: false
      },
      customer_type: {
        type: Sequelize.ENUM('individual', 'business'),
        allowNull: false,
        defaultValue: 'business'
      },
      display_name: {
        type: Sequelize.STRING(255),
        allowNull: true
      },
      email: {
        type: Sequelize.STRING(255),
        allowNull: true
      },
      phone: {
        type: Sequelize.STRING(50),
        allowNull: true
      },
      alternate_phone: {
        type: Sequelize.STRING(50),
        allowNull: true
      },
      website: {
        type: Sequelize.STRING(255),
        allowNull: true
      },
      gstin: {
        type: Sequelize.STRING(15),
        allowNull: true
      },
      pan: {
        type: Sequelize.STRING(10),
        allowNull: true
      },
      industry: {
        type: Sequelize.STRING(100),
        allowNull: true
      },
      category: {
        type: Sequelize.STRING(100),
        allowNull: true
      },
      currency: {
        type: Sequelize.STRING(3),
        allowNull: false,
        defaultValue: 'INR'
      },
      credit_limit: {
        type: Sequelize.DECIMAL(18, 2),
        allowNull: true,
        defaultValue: 0.00
      },
      payment_terms_days: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0
      },
      credit_status: {
        type: Sequelize.ENUM('good', 'on_hold', 'blocked'),
        allowNull: false,
        defaultValue: 'good'
      },
      credit_notes: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      status: {
        type: Sequelize.ENUM('active', 'inactive', 'archived'),
        allowNull: false,
        defaultValue: 'active'
      },
      notes: {
        type: Sequelize.TEXT,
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
      archived_at: {
        type: Sequelize.DATE,
        allowNull: true
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('now')
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('now')
      }
    });

    await queryInterface.addIndex('customers', ['organization_id', 'customer_code'], {
      unique: true,
      name: 'customers_org_code_unique_idx'
    });
    await queryInterface.addIndex('customers', ['organization_id', 'status'], {
      name: 'customers_org_status_idx'
    });
    await queryInterface.addIndex('customers', ['organization_id', 'customer_name'], {
      name: 'customers_org_name_idx'
    });
    await queryInterface.addIndex('customers', ['organization_id', 'email'], {
      name: 'customers_org_email_idx'
    });
    await queryInterface.addIndex('customers', ['organization_id', 'phone'], {
      name: 'customers_org_phone_idx'
    });
    await queryInterface.addIndex('customers', ['organization_id', 'gstin'], {
      name: 'customers_org_gstin_idx'
    });

    // 2. customer_contacts table
    await queryInterface.createTable('customer_contacts', {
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
      customer_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'customers',
          key: 'id'
        },
        onDelete: 'CASCADE'
      },
      contact_name: {
        type: Sequelize.STRING(255),
        allowNull: false
      },
      designation: {
        type: Sequelize.STRING(100),
        allowNull: true
      },
      email: {
        type: Sequelize.STRING(255),
        allowNull: true
      },
      phone: {
        type: Sequelize.STRING(50),
        allowNull: true
      },
      alternate_phone: {
        type: Sequelize.STRING(50),
        allowNull: true
      },
      is_primary: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false
      },
      department: {
        type: Sequelize.STRING(100),
        allowNull: true
      },
      status: {
        type: Sequelize.ENUM('active', 'inactive'),
        allowNull: false,
        defaultValue: 'active'
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('now')
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('now')
      }
    });

    await queryInterface.addIndex('customer_contacts', ['organization_id', 'customer_id'], {
      name: 'contacts_org_customer_idx'
    });
    await queryInterface.addIndex('customer_contacts', ['customer_id', 'is_primary'], {
      name: 'contacts_customer_primary_idx'
    });

    // 3. customer_addresses table
    await queryInterface.createTable('customer_addresses', {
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
      customer_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'customers',
          key: 'id'
        },
        onDelete: 'CASCADE'
      },
      address_type: {
        type: Sequelize.ENUM('billing', 'shipping', 'office', 'other'),
        allowNull: false,
        defaultValue: 'billing'
      },
      address_line_1: {
        type: Sequelize.STRING(255),
        allowNull: false
      },
      address_line_2: {
        type: Sequelize.STRING(255),
        allowNull: true
      },
      city: {
        type: Sequelize.STRING(100),
        allowNull: false
      },
      state: {
        type: Sequelize.STRING(100),
        allowNull: true
      },
      postal_code: {
        type: Sequelize.STRING(20),
        allowNull: true
      },
      country: {
        type: Sequelize.STRING(100),
        allowNull: false,
        defaultValue: 'IN'
      },
      is_default: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('now')
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('now')
      }
    });

    await queryInterface.addIndex('customer_addresses', ['organization_id', 'customer_id'], {
      name: 'addresses_org_customer_idx'
    });
    await queryInterface.addIndex('customer_addresses', ['customer_id', 'address_type', 'is_default'], {
      name: 'addresses_customer_type_default_idx'
    });

    // 4. customer_tags table
    await queryInterface.createTable('customer_tags', {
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
      tag_name: {
        type: Sequelize.STRING(100),
        allowNull: false
      },
      description: {
        type: Sequelize.STRING(255),
        allowNull: true
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('now')
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('now')
      }
    });

    await queryInterface.addIndex('customer_tags', ['organization_id', 'tag_name'], {
      unique: true,
      name: 'tags_org_name_unique_idx'
    });

    // 5. customer_tag_assignments table
    await queryInterface.createTable('customer_tag_assignments', {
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
      customer_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'customers',
          key: 'id'
        },
        onDelete: 'CASCADE'
      },
      tag_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'customer_tags',
          key: 'id'
        },
        onDelete: 'CASCADE'
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('now')
      }
    });

    await queryInterface.addIndex(
      'customer_tag_assignments',
      ['organization_id', 'customer_id', 'tag_id'],
      {
        unique: true,
        name: 'tag_assign_org_customer_tag_unique_idx'
      }
    );

    // 6. customer_notes table
    await queryInterface.createTable('customer_notes', {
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
      customer_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'customers',
          key: 'id'
        },
        onDelete: 'CASCADE'
      },
      note: {
        type: Sequelize.TEXT,
        allowNull: false
      },
      created_by: {
        type: Sequelize.UUID,
        allowNull: false
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('now')
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('now')
      }
    });

    await queryInterface.addIndex('customer_notes', ['organization_id', 'customer_id'], {
      name: 'notes_org_customer_idx'
    });

    // 7. customer_activity table
    await queryInterface.createTable('customer_activity', {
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
      customer_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'customers',
          key: 'id'
        },
        onDelete: 'CASCADE'
      },
      actor_id: {
        type: Sequelize.UUID,
        allowNull: true
      },
      activity_type: {
        type: Sequelize.STRING(100),
        allowNull: false
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: false
      },
      metadata: {
        type: Sequelize.JSON,
        allowNull: false,
        defaultValue: {}
      },
      correlation_id: {
        type: Sequelize.STRING(100),
        allowNull: true
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('now')
      }
    });

    await queryInterface.addIndex(
      'customer_activity',
      ['organization_id', 'customer_id', 'created_at'],
      {
        name: 'activity_org_customer_created_idx'
      }
    );

    // 8. customer_code_sequences table
    await queryInterface.createTable('customer_code_sequences', {
      organization_id: {
        type: Sequelize.UUID,
        primaryKey: true,
        allowNull: false
      },
      prefix: {
        type: Sequelize.STRING(20),
        allowNull: false,
        defaultValue: 'CUS-'
      },
      next_val: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 1
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('now')
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('now')
      }
    });

    // 9. outbox_events table
    await queryInterface.createTable('outbox_events', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false
      },
      event_type: {
        type: Sequelize.STRING(100),
        allowNull: false
      },
      aggregate_type: {
        type: Sequelize.STRING(50),
        allowNull: false
      },
      aggregate_id: {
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
      retry_count: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0
      },
      error: {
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
        defaultValue: Sequelize.fn('now')
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.fn('now')
      }
    });

    await queryInterface.addIndex('outbox_events', ['status', 'created_at'], {
      name: 'customer_outbox_status_created_idx'
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('outbox_events');
    await queryInterface.dropTable('customer_code_sequences');
    await queryInterface.dropTable('customer_activity');
    await queryInterface.dropTable('customer_notes');
    await queryInterface.dropTable('customer_tag_assignments');
    await queryInterface.dropTable('customer_tags');
    await queryInterface.dropTable('customer_addresses');
    await queryInterface.dropTable('customer_contacts');
    await queryInterface.dropTable('customers');
  }
};
