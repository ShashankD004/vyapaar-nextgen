import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class PaymentReferenceSequence extends Model {}

PaymentReferenceSequence.init(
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
    prefix: {
      type: DataTypes.STRING(16),
      allowNull: false,
      defaultValue: 'PAY'
    },
    last_sequence: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    }
  },
  {
    sequelize,
    modelName: 'PaymentReferenceSequence',
    tableName: 'payment_reference_sequences',
    underscored: true,
    timestamps: true
  }
);
