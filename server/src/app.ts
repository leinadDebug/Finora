import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import type { Config } from './config/env';
import { errorHandler, unknownRoute } from './middleware/errors';
import type { JsonRepository } from './repositories/jsonRepository';
import { apiRouter } from './routes';

export function createApp(repo: JsonRepository, config: Config) {
  const app = express();
  app.use(helmet());
  // Auth uses bearer tokens (no cookies), so open CORS is acceptable for this local prototype.
  app.use(cors({ exposedHeaders: ['Idempotent-Replayed'] }));
  app.use(express.json({ limit: '20kb' }));
  app.use('/api/v1', apiRouter(repo, config));
  app.use(unknownRoute);
  app.use(errorHandler);
  return app;
}
