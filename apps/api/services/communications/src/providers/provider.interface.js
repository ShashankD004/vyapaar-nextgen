/**
 * Base Communication Provider Interface
 * All channel adapters must adhere to this contract.
 */
export class BaseProvider {
  constructor(name, channel) {
    this.name = name;
    this.channel = channel;
  }

  /**
   * Dispatch a message through the provider.
   * Returns a standardized provider response:
   * {
   *   success: boolean,
   *   providerMessageId: string,
   *   status: 'accepted_by_provider' | 'delivered' | 'failed',
   *   isMock: boolean,
   *   rawResponse: object,
   *   errorCode?: string,
   *   errorMessage?: string
   * }
   */
  async send(_payload) {
    throw new Error('Method send() must be implemented by provider');
  }

  /**
   * Validates webhook signature from the provider
   */
  verifyWebhookSignature(_headers, _rawBody, _secret) {
    return true;
  }

  /**
   * Normalizes webhook payload from provider callback into standard format:
   * {
   *   providerMessageId: string,
   *   status: 'delivered' | 'failed',
   *   deliveredAt?: Date,
   *   failureReason?: string,
   *   failureCode?: string
   * }
   */
  parseWebhookPayload(_body) {
    throw new Error('Method parseWebhookPayload() must be implemented by provider');
  }
}
