import { CustomerIntelligenceProfile } from './CustomerIntelligenceProfile.js';
import { InvoiceRiskAssessment } from './InvoiceRiskAssessment.js';
import { RecoveryForecast } from './RecoveryForecast.js';
import { IntelligenceRecommendation } from './IntelligenceRecommendation.js';
import { CopilotConversation } from './CopilotConversation.js';
import { CopilotMessage } from './CopilotMessage.js';
import { IntelligenceFeedback } from './IntelligenceFeedback.js';
import { OutboxEvent } from './OutboxEvent.js';
import { ProcessedEvent } from './ProcessedEvent.js';

// Model associations
CopilotConversation.hasMany(CopilotMessage, {
  foreignKey: 'conversation_id',
  as: 'messages',
  onDelete: 'CASCADE'
});
CopilotMessage.belongsTo(CopilotConversation, {
  foreignKey: 'conversation_id',
  as: 'conversation'
});

export {
  CustomerIntelligenceProfile,
  InvoiceRiskAssessment,
  RecoveryForecast,
  IntelligenceRecommendation,
  CopilotConversation,
  CopilotMessage,
  IntelligenceFeedback,
  OutboxEvent,
  ProcessedEvent
};
