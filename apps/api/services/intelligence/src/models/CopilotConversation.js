import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class CopilotConversation extends Model {}

CopilotConversation.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    organization_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    user_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    title: {
      type: DataTypes.STRING(255),
      defaultValue: 'Cash Recovery Copilot Inquiry',
      allowNull: false
    },
    context: {
      type: DataTypes.JSON,
      allowNull: true
    }
  },
  {
    sequelize,
    tableName: 'copilot_conversations',
    timestamps: true,
    underscored: true
  }
);
