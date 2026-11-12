import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  AppError,
  BadRequestError,
  NotFoundError,
  ValidationError,
  formatErrorResponse,
  Logger,
  createEventEnvelope,
  validateEventEnvelope,
  uuidSchema,
  gstinSchema,
  validate,
  addDecimal,
  subDecimal,
  mulDecimal,
  divDecimal,
  pctOf,
  roundHalfUp,
  compareDecimal,
  sumDecimals,
  formatMoney,
  getCurrencyPrecision
} from '../src/index.js';

describe('Shared - Error Handling Utilities', () => {
  test('AppError creates operational error with correct properties', () => {
    const error = new AppError('Something went wrong', 503, 'SERVICE_UNAVAILABLE', { retry: true });
    assert.equal(error.message, 'Something went wrong');
    assert.equal(error.statusCode, 503);
    assert.equal(error.errorCode, 'SERVICE_UNAVAILABLE');
    assert.deepEqual(error.details, { retry: true });
    assert.equal(error.isOperational, true);
    assert.ok(error.timestamp);
  });

  test('BadRequestError defaults to 400 and BAD_REQUEST', () => {
    const error = new BadRequestError('Invalid input');
    assert.equal(error.statusCode, 400);
    assert.equal(error.errorCode, 'BAD_REQUEST');
  });

  test('formatErrorResponse formats AppError correctly with correlationId', () => {
    const error = new NotFoundError('Invoice not found');
    const response = formatErrorResponse(error, 'corr-1234');

    assert.equal(response.success, false);
    assert.equal(response.error.code, 'NOT_FOUND');
    assert.equal(response.error.statusCode, 404);
    assert.equal(response.error.message, 'Invoice not found');
    assert.equal(response.error.correlationId, 'corr-1234');
  });

  test('formatErrorResponse masks unexpected internal errors', () => {
    const error = new Error('Database password leak');
    const response = formatErrorResponse(error, 'corr-5678');

    assert.equal(response.success, false);
    assert.equal(response.error.code, 'INTERNAL_SERVER_ERROR');
    assert.equal(response.error.statusCode, 500);
    assert.equal(response.error.message, 'An unexpected internal error occurred');
  });
});

describe('Shared - Logging Configuration', () => {
  test('Logger respects log levels', () => {
    const logger = new Logger({ service: 'test-service', level: 'warn' });
    assert.equal(logger.shouldLog('debug'), false);
    assert.equal(logger.shouldLog('info'), false);
    assert.equal(logger.shouldLog('warn'), true);
    assert.equal(logger.shouldLog('error'), true);
  });

  test('Logger formats structured entries', () => {
    const logger = new Logger({ service: 'unit-test', level: 'info' });
    const entry = logger.formatEntry('info', 'Test log message', { correlationId: 'req-999' });

    assert.equal(entry.level, 'info');
    assert.equal(entry.service, 'unit-test');
    assert.equal(entry.message, 'Test log message');
    assert.equal(entry.correlationId, 'req-999');
    assert.ok(entry.timestamp);
  });
});

describe('Shared - Event Envelope Contracts', () => {
  test('createEventEnvelope generates compliant CloudEvents structure', () => {
    const envelope = createEventEnvelope({
      type: 'vyapaar.invoice.created',
      source: '/services/invoicing',
      data: { invoiceId: 'inv-101', amount: 5000 },
      correlationId: 'trace-xyz'
    });

    assert.ok(envelope.id);
    assert.equal(envelope.specversion, '1.0');
    assert.equal(envelope.type, 'vyapaar.invoice.created');
    assert.equal(envelope.source, '/services/invoicing');
    assert.equal(envelope.datacontenttype, 'application/json');
    assert.equal(envelope.correlationId, 'trace-xyz');
    assert.deepEqual(envelope.data, { invoiceId: 'inv-101', amount: 5000 });
  });

  test('validateEventEnvelope returns valid for well-formed envelopes', () => {
    const envelope = createEventEnvelope({
      type: 'vyapaar.payment.completed',
      source: '/services/payments',
      data: { status: 'SUCCESS' }
    });

    const result = validateEventEnvelope(envelope);
    assert.equal(result.valid, true);
  });

  test('validateEventEnvelope detects missing fields', () => {
    const result = validateEventEnvelope({ foo: 'bar' });
    assert.equal(result.valid, false);
    assert.ok(result.errors.length > 0);
  });
});

describe('Shared - Common Validation Primitives', () => {
  test('uuidSchema validates UUIDs', () => {
    const validUuid = '123e4567-e89b-12d3-a456-426614174000';
    assert.equal(uuidSchema.parse(validUuid), validUuid);
    assert.throws(() => uuidSchema.parse('not-a-uuid'));
  });

  test('gstinSchema validates Indian GSTIN format', () => {
    const validGstin = '29ABCDE1234F1Z5';
    assert.equal(gstinSchema.parse(validGstin), validGstin);
    assert.throws(() => gstinSchema.parse('INVALID_GSTIN'));
  });

  test('validate helper throws formatted ValidationError on bad input', () => {
    assert.throws(
      () => validate(uuidSchema, 'bad-input'),
      (err) => err instanceof ValidationError && err.statusCode === 422
    );
  });
});

describe('Shared - Exact Fixed-Point Decimal Arithmetic', () => {
  test('eliminates IEEE-754 float errors in addition, subtraction, multiplication, and percentages', () => {
    assert.equal(formatMoney(addDecimal('0.1', '0.2')), '0.30');
    assert.equal(formatMoney(subDecimal('1000.00', '333.33')), '666.67');
    assert.equal(mulDecimal('12.345', '3'), '37.035');
    assert.equal(roundHalfUp('37.035', 2), '37.04');
    assert.equal(pctOf('199.99', '18'), '35.9982');
    assert.equal(roundHalfUp(pctOf('199.99', '18'), 2), '36.00');
    assert.equal(divDecimal('100', '3', 4), '33.3333');
    assert.equal(compareDecimal('100.50', '100.5'), 0);
    assert.equal(compareDecimal('99.99', '100.00'), -1);
    assert.equal(sumDecimals(['10.10', '20.20', '30.30']), '60.60');
    assert.equal(getCurrencyPrecision('INR'), 2);
    assert.equal(getCurrencyPrecision('JPY'), 0);
    assert.equal(getCurrencyPrecision('KWD'), 3);
  });
});

