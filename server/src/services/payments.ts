import type { JsonRepository } from '../repositories/jsonRepository';
import type { Database, PaymentRequest } from '../types/domain';
import { AppError, notFound } from '../utils/errors';
import { id, newReference } from '../utils/security';
import { once, post } from './ledger';
import { naira, notify } from './notifications';

export const liveBeneficiary = (db: Database, userId: string, beneficiaryId: string) => {
  const found = db.beneficiaries.find((b) => b.id === beneficiaryId && b.userId === userId && !b.deletedAt);
  if (!found) throw notFound('Beneficiary');
  return found;
};

const findTransaction = (db: Database, txId: string) => db.transactions.find((t) => t.id === txId);

export const transfer = (repo: JsonRepository, userId: string, key: string, input: { beneficiaryId: string; amountMinor: number; note: string }) =>
  once(repo, userId, key, { op: 'transfer', ...input }, findTransaction, (db) => {
    const to = liveBeneficiary(db, userId, input.beneficiaryId);
    const tx = post(db, userId, {
      direction: 'out', kind: 'transfer', category: 'transfer', amountMinor: input.amountMinor,
      title: to.name, note: input.note, beneficiaryId: to.id, avatar: to.avatar,
    });
    to.lastPaidAt = tx.createdAt;
    notify(db, userId, 'transfer', 'Transfer sent', `${naira(tx.amountMinor)} to ${to.name}.`, tx.id);
    return tx;
  });

const SOURCES = { bank: 'Bank transfer top-up', card: 'Debit card top-up', ussd: 'USSD top-up' };

export const deposit = (repo: JsonRepository, userId: string, key: string, input: { amountMinor: number; source: keyof typeof SOURCES }) =>
  once(repo, userId, key, { op: 'deposit', ...input }, findTransaction, (db) => {
    const tx = post(db, userId, { direction: 'in', kind: 'deposit', category: 'topup', amountMinor: input.amountMinor, title: SOURCES[input.source], note: 'Simulated test funds' });
    notify(db, userId, 'transfer', 'Money added', `${naira(tx.amountMinor)} test funds added.`, tx.id);
    return tx;
  });

export const createRequest = (repo: JsonRepository, userId: string, key: string, input: { beneficiaryId: string; amountMinor: number; note: string }) =>
  once(repo, userId, key, { op: 'request', ...input }, (db, rid) => db.paymentRequests.find((r) => r.id === rid), (db) => {
    const from = liveBeneficiary(db, userId, input.beneficiaryId);
    const now = new Date();
    const request: PaymentRequest = {
      id: id(), userId, ...input, status: 'pending', transactionId: null, createdAt: now.toISOString(),
      reference: newReference('REQ', now, new Set(db.paymentRequests.map((r) => r.reference))),
    };
    db.paymentRequests.push(request);
    notify(db, userId, 'request', 'Request created', `${naira(input.amountMinor)} requested from ${from.name}.`);
    return request;
  });

/** Settles (simulated payer pays) or cancels a pending request. The status check makes this safe to retry. */
export const resolveRequest = (repo: JsonRepository, userId: string, requestId: string, action: 'pay' | 'cancel') =>
  repo.transaction((db) => {
    const request = db.paymentRequests.find((r) => r.id === requestId && r.userId === userId);
    if (!request) throw notFound('Payment request');
    if (request.status !== 'pending') throw new AppError(409, 'NOT_PENDING', `This request is already ${request.status}.`);
    if (action === 'cancel') {
      request.status = 'cancelled';
      return request;
    }
    // Deleted beneficiaries still resolve here so history stays intact.
    const from = db.beneficiaries.find((b) => b.id === request.beneficiaryId)!;
    const tx = post(db, userId, {
      direction: 'in', kind: 'request', category: 'transfer', amountMinor: request.amountMinor,
      title: from.name, note: request.note, beneficiaryId: from.id, avatar: from.avatar,
    });
    request.status = 'paid';
    request.transactionId = tx.id;
    notify(db, userId, 'request', 'Request paid', `${from.name} paid you ${naira(tx.amountMinor)}.`, tx.id);
    return request;
  });
