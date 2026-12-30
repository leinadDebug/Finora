import type { Request, Response } from 'express';
import type { JsonRepository } from '../repositories/jsonRepository';
import { liveBeneficiary } from '../services/payments';
import type { Beneficiary, Database } from '../types/domain';
import { AppError } from '../utils/errors';
import { id } from '../utils/security';
import * as v from '../validators/schemas';

const assertUnique = (db: Database, userId: string, username: string | undefined, exceptId?: string) => {
  if (username && db.beneficiaries.some((b) => b.userId === userId && !b.deletedAt && b.id !== exceptId && b.username === username)) {
    throw new AppError(409, 'DUPLICATE_BENEFICIARY', 'You already saved someone with that username.');
  }
};

export const beneficiaryController = (repo: JsonRepository) => ({
  list(req: Request, res: Response) {
    res.json(repo.read((db) =>
      db.beneficiaries
        .filter((b) => b.userId === req.userId && !b.deletedAt)
        .sort((a, b) => Number(b.favorite) - Number(a.favorite) || a.name.localeCompare(b.name)),
    ));
  },
  async create(req: Request, res: Response) {
    const { accountNumber, ...input } = v.beneficiarySchema.parse(req.body);
    const created = await repo.transaction((db) => {
      assertUnique(db, req.userId, input.username);
      const beneficiary: Beneficiary = {
        ...input, id: id(), userId: req.userId, accountLast4: accountNumber.slice(-4),
        avatar: input.username, favorite: false, lastPaidAt: null, deletedAt: null,
      };
      db.beneficiaries.push(beneficiary);
      return beneficiary;
    });
    res.status(201).json(created);
  },
  async update(req: Request, res: Response) {
    const patch = v.beneficiaryUpdateSchema.parse(req.body);
    res.json(await repo.transaction((db) => {
      const found = liveBeneficiary(db, req.userId, String(req.params.id));
      assertUnique(db, req.userId, patch.username, found.id);
      return Object.assign(found, patch);
    }));
  },
  async remove(req: Request, res: Response) {
    // Soft delete: past transactions keep pointing at a real record.
    await repo.transaction((db) => {
      liveBeneficiary(db, req.userId, String(req.params.id)).deletedAt = new Date().toISOString();
    });
    res.status(204).end();
  },
});
