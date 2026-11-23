import { WebhookService } from '../services/webhook.service.js';

export class WebhookController {
  static async handleWebhook(req, res, next) {
    try {
      const provider = req.params.provider;
      const rawBody = typeof req.rawBody === 'string' ? req.rawBody : JSON.stringify(req.body);

      const result = await WebhookService.handleWebhook(provider, req.headers, rawBody, req.body);
      return res.status(200).json({
        success: true,
        data: result
      });
    } catch (err) {
      next(err);
    }
  }
}
