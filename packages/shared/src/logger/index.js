/**
 * Vyapaar NextGEN - Structured Logger
 * Emits JSON logs in production and readable color-coded logs in development.
 */

const LOG_LEVELS = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40
};

export class Logger {
  /**
   * @param {object} options
   * @param {string} [options.service='vyapaar-service']
   * @param {string} [options.level='info']
   */
  constructor({ service = 'vyapaar-service', level = process.env.LOG_LEVEL || 'info' } = {}) {
    this.service = service;
    this.level = level.toLowerCase();
    this.levelValue = LOG_LEVELS[this.level] || LOG_LEVELS.info;
  }

  shouldLog(level) {
    return (LOG_LEVELS[level] || 0) >= this.levelValue;
  }

  formatEntry(level, message, meta = {}) {
    const timestamp = new Date().toISOString();
    return {
      timestamp,
      level,
      service: this.service,
      message,
      ...(meta.correlationId ? { correlationId: meta.correlationId } : {}),
      ...(Object.keys(meta).length > 0 ? { meta } : {})
    };
  }

  debug(message, meta) {
    if (this.shouldLog('debug')) {
      console.debug(JSON.stringify(this.formatEntry('debug', message, meta)));
    }
  }

  info(message, meta) {
    if (this.shouldLog('info')) {
      console.info(JSON.stringify(this.formatEntry('info', message, meta)));
    }
  }

  warn(message, meta) {
    if (this.shouldLog('warn')) {
      console.warn(JSON.stringify(this.formatEntry('warn', message, meta)));
    }
  }

  error(message, meta) {
    if (this.shouldLog('error')) {
      if (meta instanceof Error) {
        meta = {
          errorMessage: meta.message,
          stack: meta.stack,
          ...(meta.details ? { details: meta.details } : {})
        };
      }
      console.error(JSON.stringify(this.formatEntry('error', message, meta)));
    }
  }

  /**
   * Create a child logger bound with additional default metadata (e.g., correlationId)
   */
  child(defaultMeta = {}) {
    const childLogger = new Logger({ service: this.service, level: this.level });
    const originalFormat = childLogger.formatEntry.bind(childLogger);
    childLogger.formatEntry = (lvl, msg, meta = {}) => {
      return originalFormat(lvl, msg, { ...defaultMeta, ...meta });
    };
    return childLogger;
  }
}

export function createLogger(serviceName, options = {}) {
  return new Logger({ service: serviceName, ...options });
}

export const logger = new Logger({ service: 'gateway' });

