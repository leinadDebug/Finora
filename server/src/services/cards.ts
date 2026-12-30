import type { JsonRepository } from '../repositories/jsonRepository';
import type { Card, Category, Database } from '../types/domain';
import { AppError, notFound } from '../utils/errors';
import { id } from '../utils/security';
import { monthKey } from '../utils/time';
import { hubFor } from './hub';
import { accountFor, once, post } from './ledger';
import { naira, notify } from './notifications';

const ownCard = (db: Database, userId: string, cardId: string) => {
  const card = db.cards.find((c) => c.id === cardId && c.userId === userId && c.status !== 'cancelled');
  if (!card) throw notFound('Card');
  return card;
};

export const cardSpent = (db: Database, cardId: string, month = monthKey(new Date())) =>
  db.transactions
    .filter((t) => t.cardId === cardId && t.direction === 'out' && monthKey(new Date(t.createdAt)) === month)
    .reduce((sum, t) => sum + t.amountMinor, 0);

export const listCards = (repo: JsonRepository, userId: string) =>
  repo.read((db) =>
    db.cards.filter((c) => c.userId === userId && c.status !== 'cancelled').map((c) => ({ ...c, spentThisMonthMinor: cardSpent(db, c.id) })),
  );

export const createCard = (repo: JsonRepository, userId: string, label: string, color: Card['color'] = 'black') =>
  repo.transaction((db) => {
    if (db.cards.filter((c) => c.userId === userId && c.status !== 'cancelled').length >= 3) {
      throw new AppError(409, 'CARD_LIMIT', 'You can hold up to 3 virtual cards. Cancel one first.');
    }
    const user = db.users.find((u) => u.id === userId)!;
    const taken = new Set(db.cards.map((c) => c.last4));
    let last4: string;
    do last4 = String(1000 + Math.floor(Math.random() * 9000));
    while (taken.has(last4));
    const now = new Date();
    const card: Card = {
      id: id(), userId, accountId: accountFor(db, userId).id, label, color, holder: `${user.firstName} ${user.lastName}`, last4,
      expiry: `${String(now.getUTCMonth() + 1).padStart(2, '0')}/${String((now.getUTCFullYear() + 3) % 100)}`,
      status: 'active', monthlyLimitMinor: 30_000_000, perTransactionLimitMinor: 10_000_000, createdAt: now.toISOString(),
    };
    db.cards.push(card);
    notify(db, userId, 'card', 'Virtual card created', `${label} •••• ${last4} is ready for test purchases.`);
    return { ...card, spentThisMonthMinor: 0 };
  });

export const updateCard = (repo: JsonRepository, userId: string, cardId: string, patch: Partial<Pick<Card, 'status' | 'monthlyLimitMinor' | 'perTransactionLimitMinor'>>) =>
  repo.transaction((db) => {
    const card = ownCard(db, userId, cardId);
    const next = { ...card, ...patch };
    if (next.perTransactionLimitMinor > next.monthlyLimitMinor) {
      throw new AppError(400, 'INVALID_LIMIT', 'Per-purchase limit cannot exceed the monthly limit.');
    }
    const statusChanged = next.status !== card.status;
    Object.assign(card, next);
    if (statusChanged) notify(db, userId, 'card', `Card ${card.status}`, `${card.label} •••• ${card.last4} is now ${card.status}.`);
    return { ...card, spentThisMonthMinor: cardSpent(db, card.id) };
  });

export const purchase = (repo: JsonRepository, userId: string, key: string, cardId: string, input: { merchant: string; category: Category; amountMinor: number }) =>
  once(repo, userId, key, { op: 'purchase', cardId, ...input }, (db, txId) => db.transactions.find((t) => t.id === txId), (db) => {
    const card = ownCard(db, userId, cardId);
    if (card.status === 'frozen') throw new AppError(422, 'CARD_FROZEN', 'Declined: this card is frozen.');
    if (input.amountMinor > card.perTransactionLimitMinor) {
      throw new AppError(422, 'CARD_LIMIT', `Declined: above the ${naira(card.perTransactionLimitMinor)} per-purchase limit.`);
    }
    if (cardSpent(db, card.id) + input.amountMinor > card.monthlyLimitMinor) {
      throw new AppError(422, 'CARD_LIMIT', 'Declined: this would exceed the monthly card limit.');
    }
    const hub = hubFor(db, userId);
    if (!hub.flags.online) throw new AppError(422, 'CARD_CONTROL', 'Declined: online payments are switched off.');
    const tx = post(db, userId, { direction: 'out', kind: 'card', category: input.category, amountMinor: input.amountMinor, title: input.merchant, cardId });
    // Round up to the next ₦1,000 and move the difference into the first savings goal, if affordable.
    const spare = (100_000 - (input.amountMinor % 100_000)) % 100_000;
    const goal = hub.goals.find((g) => g.id === 'goal-emergency') ?? hub.goals[0];
    if (hub.flags.roundups && goal && spare > 0 && accountFor(db, userId).balanceMinor >= spare) {
      post(db, userId, { direction: 'out', kind: 'transfer', category: 'other', amountMinor: spare, title: `Round-up to ${goal.name}` });
      goal.savedMinor += spare;
      hub.roundups.unshift({ id: tx.id, title: input.merchant, amountMinor: spare, createdAt: tx.createdAt });
    }
    notify(db, userId, 'card', 'Card purchase', `${naira(tx.amountMinor)} at ${input.merchant}.`, tx.id);
    return tx;
  });
