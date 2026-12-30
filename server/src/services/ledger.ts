import type { JsonRepository } from '../repositories/jsonRepository';
import type { Account, Database, Transaction } from '../types/domain';
import { AppError } from '../utils/errors';
import { id, newReference, sha256 } from '../utils/security';

export type Posting = Pick<Transaction, 'direction' | 'kind' | 'category' | 'amountMinor' | 'title'> &
  Partial<Pick<Transaction, 'note' | 'beneficiaryId' | 'cardId' | 'avatar'>>;

export const accountFor = (db: Database, userId: string): Account => {
  const account = db.accounts.find((a) => a.userId === userId);
  if (!account) throw new AppError(404, 'NOT_FOUND', 'Account not found.');
  return account;
};

/**
 * The only code path allowed to change a balance. Must be called inside repo.transaction(),
 * so the balance update and the history entry commit together or not at all.
 */
export function post(db: Database, userId: string, posting: Posting, now = new Date()): Transaction {
  const account = accountFor(db, userId);
  const { amountMinor, direction } = posting;
  if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) throw new AppError(400, 'INVALID_AMOUNT', 'Invalid amount.');
  if (direction === 'out' && amountMinor > account.balanceMinor) {
    throw new AppError(422, 'INSUFFICIENT_FUNDS', 'Your available balance is too low for this payment.');
  }
  const next = account.balanceMinor + (direction === 'in' ? amountMinor : -amountMinor);
  if (!Number.isSafeInteger(next)) throw new AppError(422, 'BALANCE_LIMIT', 'Balance limit exceeded.');
  account.balanceMinor = next;
  const transaction: Transaction = {
    note: '', beneficiaryId: null, cardId: null, avatar: null,
    ...posting,
    id: id(),
    userId,
    accountId: account.id,
    reference: newReference('FNR', now, new Set(db.transactions.map((t) => t.reference))),
    balanceAfterMinor: next,
    status: 'completed',
    createdAt: now.toISOString(),
  };
  db.transactions.push(transaction);
  return transaction;
}

/**
 * Runs a money-moving operation exactly once per (user, Idempotency-Key).
 * Replaying the same key returns the original result; reusing it for a different request is rejected.
 */
export function once<T extends { id: string }>(
  repo: JsonRepository,
  userId: string,
  key: string,
  request: unknown,
  find: (db: Database, resourceId: string) => T | undefined,
  execute: (db: Database) => T,
): Promise<{ result: T; replayed: boolean }> {
  const fingerprint = sha256(JSON.stringify(request));
  return repo.transaction((db) => {
    const previous = db.idempotency.find((r) => r.userId === userId && r.key === key);
    if (previous) {
      if (previous.fingerprint !== fingerprint) {
        throw new AppError(409, 'IDEMPOTENCY_CONFLICT', 'This request key was already used for a different payment.');
      }
      const original = find(db, previous.resourceId);
      if (!original) throw new AppError(409, 'IDEMPOTENCY_CONFLICT', 'The original result is no longer available.');
      return { result: original, replayed: true };
    }
    const result = execute(db);
    db.idempotency.push({ userId, key, fingerprint, resourceId: result.id, createdAt: new Date().toISOString() });
    return { result, replayed: false };
  });
}
