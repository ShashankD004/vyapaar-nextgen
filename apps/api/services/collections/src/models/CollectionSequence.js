import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class CollectionSequence extends Model {}

CollectionSequence.init(
  {
    organization_id: {
      type: DataTypes.UUID,
      allowNull: false,
      primaryKey: true
    },
    sequence_type: {
      type: DataTypes.STRING(32),
      allowNull: false,
      primaryKey: true
    },
    period_prefix: {
      type: DataTypes.STRING(16),
      allowNull: false,
      primaryKey: true
    },
    current_number: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    }
  },
  {
    sequelize,
    tableName: 'collection_sequences',
    underscored: true,
    timestamps: true
  }
);
