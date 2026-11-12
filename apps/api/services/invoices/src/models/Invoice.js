import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const Invoice = sequelize.define(
  'Invoice',
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    organization_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    invoice_number: {
      type: DataTypes.STRING(64),
      allowNull: true
    },
    draft_reference: {
      type: DataTypes.STRING(64),
      allowNull: false
    },
    customer_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    customer_name: {
      type: DataTypes.STRING(255),
      allowNull: false
    },
    customer_gstin: {
      type: DataTypes.STRING(20),
      allowNull: true
    },
    customer_snapshot: {
      type: DataTypes.JSON,
      allowNull: false
    },
    supply_type: {
      type: DataTypes.ENUM('intra_state', 'inter_state', 'export'),
      allowNull: false,
      defaultValue: 'intra_state'
    },
    place_of_supply: {
      type: DataTypes.STRING(100),
      allowNull: true
    },
    po_number: {
      type: DataTypes.STRING(80),
      allowNull: true
    },
    issue_date: {
      type: DataTypes.DATEONLY,
      allowNull: false
    },
    due_date: {
      type: DataTypes.DATEONLY,
      allowNull: false
    },
    payment_terms_days: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 30
    },
    currency: {
      type: DataTypes.STRING(3),
      allowNull: false,
      defaultValue: 'INR'
    },
    discount_type: {
      type: DataTypes.ENUM('none', 'percentage', 'fixed'),
      allowNull: false,
      defaultValue: 'none'
    },
    discount_value: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
      defaultValue: 0.0
    },
    subtotal: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
      defaultValue: 0.0
    },
    discount_total: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
      defaultValue: 0.0
    },
    taxable_amount: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
      defaultValue: 0.0
    },
    tax_total: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
      defaultValue: 0.0
    },
    round_off: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
      defaultValue: 0.0
    },
    grand_total: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
      defaultValue: 0.0
    },
    paid_amount: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
      defaultValue: 0.0
    },
    credited_amount: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
      defaultValue: 0.0
    },
    balance_due: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
      defaultValue: 0.0
    },
    status: {
      type: DataTypes.ENUM('draft', 'issued', 'partially_paid', 'paid', 'voided'),
      allowNull: false,
      defaultValue: 'draft'
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    terms_and_conditions: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    revised_from_invoice_id: {
      type: DataTypes.UUID,
      allowNull: true
    },
    issued_at: {
      type: DataTypes.DATE,
      allowNull: true
    },
    issued_by: {
      type: DataTypes.UUID,
      allowNull: true
    },
    voided_at: {
      type: DataTypes.DATE,
      allowNull: true
    },
    voided_by: {
      type: DataTypes.UUID,
      allowNull: true
    },
    void_reason: {
      type: DataTypes.STRING(500),
      allowNull: true
    },
    created_by: {
      type: DataTypes.UUID,
      allowNull: true
    },
    updated_by: {
      type: DataTypes.UUID,
      allowNull: true
    }
  },
  {
    tableName: 'invoices',
    underscored: true,
    timestamps: true
  }
);
