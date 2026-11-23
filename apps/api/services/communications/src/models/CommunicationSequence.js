import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class CommunicationSequence extends Model {}

CommunicationSequence.init(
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
    sequence_type: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: 'COMMUNICATION'
    },
    period_prefix: {
      type: DataTypes.STRING(32),
      allowNull: false
    },
    current_number: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    }
  },
  {
    sequelize,
    tableName: 'communication_sequences',
    underscored: true,
    timestamps: true
  }
);
