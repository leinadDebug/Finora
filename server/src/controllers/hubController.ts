import type { Request, Response } from 'express';
import type { JsonRepository } from '../repositories/jsonRepository';
import { hubFor, newHub } from '../services/hub';
import { once } from '../services/ledger';
import { RATES, STOCKS } from '../services/market';
import { balanceWith, contextFor, OPERATIONS, type OperationName } from '../services/operations';
import { notFound } from '../utils/errors';
import { id } from '../utils/security';
import * as v from '../validators/schemas';

export const hubController = (repo: JsonRepository) => ({
  get(req: Request, res: Response) {
    const hub = repo.read((db) => db.hubs.find((h) => h.userId === req.userId)) ?? newHub(req.userId);
    res.json({
      ...hub,
      groups: hub.groups.map((g) => ({ ...g, balances: Object.fromEntries(g.memberIds.map((m) => [m, balanceWith(g, m)])) })),
      stocks: STOCKS,
      rates: RATES,
    });
  },
  async run(req: Request, res: Response) {
    const name = String(req.params.operation);
    if (!Object.hasOwn(OPERATIONS, name)) throw notFound('Operation');
    const operation = OPERATIONS[name as OperationName];
    const input = operation.schema.parse(req.body ?? {});
    const run = operation.run as (ctx: ReturnType<typeof contextFor>, input: unknown) => unknown;
    if (!operation.money) {
      const result = await repo.transaction((db) => run(contextFor(db, req.userId, hubFor(db, req.userId)), input));
      return void res.json(result ?? { ok: true });
    }
    const key = v.idempotencyKeySchema.parse(req.headers['idempotency-key']);
    const { result, replayed } = await once(
      repo, req.userId, key, { op: name, input },
      (db, txId) => db.transactions.find((t) => t.id === txId),
      (db) => (run(contextFor(db, req.userId, hubFor(db, req.userId)), input) as { id: string } | undefined) ?? { id: id() },
    );
    res.status(replayed ? 200 : 201).json(result);
  },
});
