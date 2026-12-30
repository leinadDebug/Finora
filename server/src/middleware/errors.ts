import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/errors';

export const unknownRoute: RequestHandler = () => {
  throw new AppError(404, 'NOT_FOUND', 'Route not found.');
};

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ZodError) {
    const issue = error.issues[0];
    return void res.status(400).json({ error: { code: 'VALIDATION', message: issue.message, field: issue.path.join('.') } });
  }
  if (error instanceof AppError) return void res.status(error.status).json({ error: { code: error.code, message: error.message } });
  if (error?.type === 'entity.parse.failed') return void res.status(400).json({ error: { code: 'VALIDATION', message: 'Malformed JSON.' } });
  if (error?.type === 'entity.too.large') return void res.status(413).json({ error: { code: 'TOO_LARGE', message: 'Request too large.' } });
  console.error(error);
  res.status(500).json({ error: { code: 'INTERNAL', message: 'Something went wrong on our side.' } });
};
