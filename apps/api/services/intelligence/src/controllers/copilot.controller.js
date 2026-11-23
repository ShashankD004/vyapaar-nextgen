import { CopilotService } from '../services/copilot.service.js';

export const CopilotController = {
  async inquire(req, res, next) {
    try {
      const { conversationId, message } = req.body;
      const result = await CopilotService.processInquiry({
        organizationId: req.organizationId,
        userId: req.user?.id || req.user?.userId || 'usr-anonymous',
        conversationId,
        message
      });
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  },

  async listMessages(req, res, next) {
    try {
      const records = await CopilotService.listMessages(req.organizationId, req.params.conversationId);
      res.status(200).json({ success: true, data: records });
    } catch (err) {
      next(err);
    }
  }
};
