import type { Request, Response } from 'express';
import type { JsonRepository } from '../repositories/jsonRepository';
import * as payments from '../services/payments';
import { notFound } from '../utils/errors';
import { localDay } from '../utils/time';
import * as v from '../validators/schemas';

const key = (req: Request) => v.idempotencyKeySchema.parse(req.headers['idempotency-key']);
const send = <T>(res: Response, { result, replayed }: { result: T; replayed: boolean }) =>
  res.status(replayed ? 200 : 201).set('Idempotent-Replayed', String(replayed)).json(result);

export const moneyController = (repo: JsonRepository) => ({
  listTransactions(req: Request, res: Response) {
    const f = v.transactionQuerySchema.parse(req.query);
    const q = f.q?.toLowerCase();
    const matches = repo.read((db) =>
      db.transactions.filter((t) => {
        if (t.userId !== req.userId) return false;
        if (f.direction && t.direction !== f.direction) return false;
        if (f.category && t.category !== f.category) return false;
        if (f.cardId && t.cardId !== f.cardId) return false;
        if (f.min !== undefined && t.amountMinor < f.min) return false;
        if (f.max !== undefined && t.amountMinor > f.max) return false;
        if (q && !`${t.title} ${t.note} ${t.reference} ${t.category}`.toLowerCase().includes(q)) return false;
        const day = localDay(new Date(t.createdAt));
        return (!f.from || day >= f.from) && (!f.to || day <= f.to);
      }),
    );
    // Stored oldest-first; reverse before the stable sort so ties stay newest-first.
    matches.reverse().sort((a, b) =>
      f.sort === 'amount' ? b.amountMinor - a.amountMinor : f.sort === 'oldest' ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt));
    const next = f.offset + f.limit;
    res.json({ items: matches.slice(f.offset, next), total: matches.length, nextOffset: next < matches.length ? next : null });
  },
  getTransaction(req: Request, res: Response) {
    const result = repo.read((db) => {
      const tx = db.transactions.find((t) => t.id === req.params.id && t.userId === req.userId);
      if (!tx) return null;
      const b = db.beneficiaries.find((x) => x.id === tx.beneficiaryId);
      const card = db.cards.find((x) => x.id === tx.cardId);
      return {
        ...tx,
        counterparty: b ? `${b.bankName} •••• ${b.accountLast4}` : null,
        cardLast4: card?.last4 ?? null,
      };
    });
    if (!result) throw notFound('Transaction');
    res.json(result);
  },
  async transfer(req: Request, res: Response) {
    send(res, await payments.transfer(repo, req.userId, key(req), v.transferSchema.parse(req.body)));
  },
  async deposit(req: Request, res: Response) {
    send(res, await payments.deposit(repo, req.userId, key(req), v.depositSchema.parse(req.body)));
  },
  listRequests(req: Request, res: Response) {
    res.json(repo.read((db) =>
      db.paymentRequests.filter((r) => r.userId === req.userId).reverse().map((r) => {
        const b = db.beneficiaries.find((x) => x.id === r.beneficiaryId)!;
        return { ...r, name: b.name, avatar: b.avatar };
      }),
    ));
  },
  async createRequest(req: Request, res: Response) {
    send(res, await payments.createRequest(repo, req.userId, key(req), v.paymentRequestSchema.parse(req.body)));
  },
  async payRequest(req: Request, res: Response) {
    res.json(await payments.resolveRequest(repo, req.userId, String(req.params.id), 'pay'));
  },
  async cancelRequest(req: Request, res: Response) {
    res.json(await payments.resolveRequest(repo, req.userId, String(req.params.id), 'cancel'));
  },
});
