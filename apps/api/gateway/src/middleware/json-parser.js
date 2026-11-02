import express from 'express';
import { config } from '../config/index.js';
import { BadRequestError } from '@vyapaar/shared';

/**
 * Express middleware array providing safe JSON parsing with size limits and syntax error handling.
 */
export const safeJsonParser = [
  express.json({ limit: config.bodyLimit }),
  (err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
      return next(new BadRequestError('Malformed JSON payload: syntax error in request body', {
        syntaxError: err.message
      }));
    }
    next(err);
  }
];
