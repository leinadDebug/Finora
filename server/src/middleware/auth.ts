import type { RequestHandler } from 'express';
import type { JsonRepository } from '../repositories/jsonRepository';
import { authenticate } from '../services/auth';
import { AppError } from '../utils/errors';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request { userId: string; token: string }
  }
}

export const requireAuth = (repo: JsonRepository): RequestHandler => (req, _res, next) => {
  const token = req.headers.authorization?.replace(/^Bearer /, '') ?? '';
  const userId = token ? authenticate(repo, token) : null;
  if (!userId) throw new AppError(401, 'UNAUTHENTICATED', 'Your session has expired. Sign in again.');
  req.userId = userId;
  req.token = token;
  next();
};
