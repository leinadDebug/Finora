import type { RequestHandler } from 'express';
import { AppError } from '../utils/errors';

/** Small in-memory limiter for credential endpoints. */
export function rateLimit(max: number, windowMs: number): RequestHandler {
  const hits = new Map<string, { count: number; reset: number }>();
  return (req, _res, next) => {
    const now = Date.now();
    const key = req.ip ?? 'unknown';
    let entry = hits.get(key);
    if (!entry || entry.reset < now) hits.set(key, (entry = { count: 0, reset: now + windowMs }));
    if (++entry.count > max) throw new AppError(429, 'RATE_LIMITED', 'Too many attempts. Try again in a few minutes.');
    next();
  };
}
