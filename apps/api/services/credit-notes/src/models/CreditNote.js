import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

export const CreditNote = sequelize.define(
  'CreditNote',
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
    credit_note_number: {
      type: DataTypes.STRING(64),
      allowNull: true
    },
    draft_reference: {
      type: DataTypes.STRING(64),
      allowNull: false
    },
    invoice_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    invoice_number_snapshot: {
      type: DataTypes.STRING(64),
      allowNull: false
    },
    invoice_date_snapshot: {
      type: DataTypes.DATEONLY,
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
    supplier_snapshot: {
      type: DataTypes.JSON,
      allowNull: true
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
    is_tax_inclusive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false
    },
    status: {
      type: DataTypes.ENUM(
        'DRAFT',
        'PENDING_APPROVAL',
        'APPROVED',
        'ISSUED',
        'PARTIALLY_APPLIED',
        'FULLY_APPLIED',
        'VOIDED'
      ),
      allowNull: false,
      defaultValue: 'DRAFT'
    },
    issue_date: {
      type: DataTypes.DATEONLY,
      allowNull: false
    },
    reason_code: {
      type: DataTypes.STRING(50),
      allowNull: false
    },
    reason_description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    currency: {
      type: DataTypes.STRING(3),
      allowNull: false,
      defaultValue: 'INR'
    },
    subtotal: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
      defaultValue: 0.0
    },
    discount_amount: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
      defaultValue: 0.0
    },
    taxable_amount: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
      defaultValue: 0.0
    },
    tax_amount: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
      defaultValue: 0.0
    },
    total_amount: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
      defaultValue: 0.0
    },
    applied_amount: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
      defaultValue: 0.0
    },
    remaining_credit_amount: {
      type: DataTypes.DECIMAL(18, 2),
      allowNull: false,
      defaultValue: 0.0
    },
    idempotency_key: {
      type: DataTypes.STRING(128),
      allowNull: true
    },
    created_by: {
      type: DataTypes.UUID,
      allowNull: true
    },
    submitted_by: {
      type: DataTypes.UUID,
      allowNull: true
    },
    submitted_at: {
      type: DataTypes.DATE,
      allowNull: true
    },
    approved_by: {
      type: DataTypes.UUID,
      allowNull: true
    },
    approved_at: {
      type: DataTypes.DATE,
      allowNull: true
    },
    rejected_by: {
      type: DataTypes.UUID,
      allowNull: true
    },
    rejected_at: {
      type: DataTypes.DATE,
      allowNull: true
    },
    rejection_reason: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    issued_by: {
      type: DataTypes.UUID,
      allowNull: true
    },
    issued_at: {
      type: DataTypes.DATE,
      allowNull: true
    },
    voided_by: {
      type: DataTypes.UUID,
      allowNull: true
    },
    voided_at: {
      type: DataTypes.DATE,
      allowNull: true
    },
    void_reason: {
      type: DataTypes.TEXT,
      allowNull: true
    }
  },
  {
    tableName: 'credit_notes',
    underscored: true,
    timestamps: true
  }
);
