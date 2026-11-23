import { CHANNELS } from '../constants/communications.constants.js';
import { MockEmailProvider, SmtpEmailProvider } from './email.provider.js';
import { MockSmsProvider, GupshupSmsProvider } from './sms.provider.js';
import { MockWhatsAppProvider, MetaWhatsAppProvider } from './whatsapp.provider.js';
import { config } from '../config/env.js';

export class ProviderRegistry {
  constructor() {
    this.mockProviders = {
      [CHANNELS.EMAIL]: new MockEmailProvider(),
      [CHANNELS.SMS]: new MockSmsProvider(),
      [CHANNELS.WHATSAPP]: new MockWhatsAppProvider()
    };

    this.productionProviders = {
      [CHANNELS.EMAIL]: new SmtpEmailProvider(),
      [CHANNELS.SMS]: new GupshupSmsProvider(),
      [CHANNELS.WHATSAPP]: new MetaWhatsAppProvider()
    };
  }

  getProvider(channel, forceMock = false) {
    const isMock = forceMock || config.isTest || config.providerMode === 'mock';
    const registry = isMock ? this.mockProviders : this.productionProviders;
    const provider = registry[channel];

    if (!provider) {
      throw new Error(`Unsupported communication channel or provider: ${channel}`);
    }

    return provider;
  }
}

export const providerRegistry = new ProviderRegistry();
