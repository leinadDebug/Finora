import type { Request, Response } from 'express';
import type { JsonRepository } from '../repositories/jsonRepository';
import * as cards from '../services/cards';
import * as v from '../validators/schemas';

export const cardController = (repo: JsonRepository) => ({
  list(req: Request, res: Response) {
    res.json(cards.listCards(repo, req.userId));
  },
  async create(req: Request, res: Response) {
    const { label, color } = v.cardCreateSchema.parse(req.body);
    res.status(201).json(await cards.createCard(repo, req.userId, label, color));
  },
  async update(req: Request, res: Response) {
    res.json(await cards.updateCard(repo, req.userId, String(req.params.id), v.cardUpdateSchema.parse(req.body)));
  },
  async purchase(req: Request, res: Response) {
    const key = v.idempotencyKeySchema.parse(req.headers['idempotency-key']);
    const { result, replayed } = await cards.purchase(repo, req.userId, key, String(req.params.id), v.purchaseSchema.parse(req.body));
    res.status(replayed ? 200 : 201).json(result);
  },
});
