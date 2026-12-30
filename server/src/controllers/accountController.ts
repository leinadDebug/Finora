import type { Request, Response } from 'express';
import type { JsonRepository } from '../repositories/jsonRepository';
import { publicUser } from '../services/auth';
import { accountFor } from '../services/ledger';
import { seedDatabase } from '../services/seed';
import type { Database } from '../types/domain';
import { AppError } from '../utils/errors';
import * as v from '../validators/schemas';

const me = (db: Database, userId: string) => db.users.find((u) => u.id === userId)!;

export const accountController = (repo: JsonRepository) => ({
  me(req: Request, res: Response) {
    res.json(repo.read((db) => publicUser(me(db, req.userId))));
  },
  async updateProfile(req: Request, res: Response) {
    const patch = v.profileSchema.parse(req.body);
    res.json(await repo.transaction((db) => {
      if (patch.username && db.users.some((u) => u.id !== req.userId && u.username === patch.username)) {
        throw new AppError(409, 'USERNAME_TAKEN', 'That username is taken.');
      }
      return publicUser(Object.assign(me(db, req.userId), patch));
    }));
  },
  async updatePreferences(req: Request, res: Response) {
    const patch = v.preferencesSchema.parse(req.body);
    res.json(await repo.transaction((db) => {
      Object.assign(me(db, req.userId).preferences, patch);
      return publicUser(me(db, req.userId));
    }));
  },
  list(req: Request, res: Response) {
    res.json(repo.read((db) => db.accounts.filter((a) => a.userId === req.userId)));
  },
  async setBudget(req: Request, res: Response) {
    const { monthlyBudgetMinor } = v.budgetSchema.parse(req.body);
    res.json(await repo.transaction((db) => Object.assign(accountFor(db, req.userId), { monthlyBudgetMinor })));
  },
  /** Restores the seeded demo data for the demo user only, keeping current sessions signed in. */
  async resetDemo(req: Request, res: Response) {
    if (req.userId !== 'user-demo') throw new AppError(403, 'DEMO_ONLY', 'Only the demo account can be reset.');
    await repo.transaction((db) => {
      const fresh = seedDatabase();
      for (const key of ['accounts', 'beneficiaries', 'transactions', 'paymentRequests', 'cards', 'notifications'] as const) {
        (db[key] as { userId: string }[]) = [...db[key].filter((r) => r.userId !== req.userId), ...fresh[key]];
      }
      db.idempotency = db.idempotency.filter((r) => r.userId !== req.userId);
      db.hubs = db.hubs.filter((h) => h.userId !== req.userId);
    });
    res.status(204).end();
  },
});
