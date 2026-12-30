import type { Request, Response } from 'express';
import type { JsonRepository } from '../repositories/jsonRepository';
import { spendingAnalytics } from '../services/analytics';
import { notFound } from '../utils/errors';
import * as v from '../validators/schemas';

export const insightController = (repo: JsonRepository) => ({
  spending(req: Request, res: Response) {
    const { month } = v.analyticsQuerySchema.parse(req.query);
    res.json(repo.read((db) => spendingAnalytics(db, req.userId, month)));
  },
  notifications(req: Request, res: Response) {
    res.json(repo.read((db) => db.notifications.filter((n) => n.userId === req.userId).reverse().slice(0, 50)));
  },
  async readOne(req: Request, res: Response) {
    await repo.transaction((db) => {
      const found = db.notifications.find((n) => n.id === req.params.id && n.userId === req.userId);
      if (!found) throw notFound('Notification');
      found.read = true;
    });
    res.status(204).end();
  },
  async readAll(req: Request, res: Response) {
    await repo.transaction((db) => db.notifications.filter((n) => n.userId === req.userId).forEach((n) => (n.read = true)));
    res.status(204).end();
  },
});
