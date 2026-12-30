import { z } from 'zod';
import type { Category, Database, Transaction } from '../types/domain';
import type { Hub } from '../types/features';
import { AppError, notFound } from '../utils/errors';
import { id } from '../utils/security';
import { amountMinor } from '../validators/schemas';
import { accountFor, post, type Posting } from './ledger';
import { RATES, STOCKS, type Symbol } from './market';
import { naira, notify } from './notifications';
import { liveBeneficiary } from './payments';

const text = z.string().trim().min(1, 'Required.').max(60);
const ref = z.string().min(1).max(60);
const symbol = z.enum(Object.keys(STOCKS) as [Symbol, ...Symbol[]]);
const currency = z.enum(['USD', 'GBP', 'EUR']);
const date = z.iso.date();

interface Ctx { db: Database; hub: Hub; userId: string; pay: (p: Partial<Posting> & Pick<Posting, 'amountMinor' | 'title'>) => Transaction }
interface Op<S extends z.ZodType = z.ZodType> { schema: S; money: boolean; run: (ctx: Ctx, input: z.infer<S>) => unknown }
const op = <S extends z.ZodType>(money: boolean, schema: S, run: Op<S>['run']): Op<S> => ({ money, schema, run });

const find = <T extends { id: string }>(list: T[], itemId: string, what: string): T => {
  const item = list.find((x) => x.id === itemId);
  if (!item) throw notFound(what);
  return item;
};
const fail = (code: string, message: string): never => { throw new AppError(422, code, message); };
const out = (ctx: Ctx, amount: number, title: string, category: Category = 'bills', note = '') =>
  ctx.pay({ direction: 'out', kind: 'transfer', category, amountMinor: amount, title, note });
const into = (ctx: Ctx, amount: number, title: string, note = '') =>
  ctx.pay({ direction: 'in', kind: 'income', category: 'income', amountMinor: amount, title, note });

/** Equal split in whole kobo; the first people absorb the remainder. */
export const splitEvenly = (total: number, ids: string[]) =>
  Object.fromEntries(ids.map((who, i) => [who, Math.floor(total / ids.length) + (i < total % ids.length ? 1 : 0)]));

/** What a member owes you (positive) or you owe them (negative). */
export const balanceWith = (group: Hub['groups'][number], memberId: string) =>
  group.expenses.reduce((sum, e) => sum + (e.paidBy === 'me' ? e.split[memberId] ?? 0 : e.paidBy === memberId ? -(e.split.me ?? 0) : 0), 0) -
  group.settlements.filter((s) => s.memberId === memberId).reduce((sum, s) => sum + s.amountMinor, 0);

export const OPERATIONS = {
  'flag.set': op(false, z.strictObject({ key: z.string().regex(/^[A-Za-z]{2,30}$/), value: z.boolean() }), ({ hub }, i) => { hub.flags[i.key] = i.value; }),

  'goal.create': op(false, z.strictObject({ name: text, targetMinor: amountMinor }), ({ hub }, i) => { hub.goals.push({ id: id(), ...i, icon: 'target', savedMinor: 0 }); }),
  'goal.move': op(true, z.strictObject({ goalId: ref, amountMinor, direction: z.enum(['add', 'withdraw']) }), (ctx, i) => {
    const goal = find(ctx.hub.goals, i.goalId, 'Goal');
    if (i.direction === 'withdraw' && i.amountMinor > goal.savedMinor) fail('INSUFFICIENT_SAVINGS', 'That is more than this goal holds.');
    const tx = i.direction === 'add' ? out(ctx, i.amountMinor, `Saved to ${goal.name}`, 'other') : into(ctx, i.amountMinor, `From ${goal.name}`);
    goal.savedMinor += i.direction === 'add' ? i.amountMinor : -i.amountMinor;
    return tx;
  }),

  'bill.add': op(false, z.strictObject({ name: text, account: text, amountMinor, due: date }), ({ hub }, i) => { hub.bills.push({ id: id(), ...i, icon: 'receipt', autopay: false, paidAt: null }); }),
  'bill.pay': op(true, z.strictObject({ billId: ref, amountMinor }), (ctx, i) => {
    const bill = find(ctx.hub.bills, i.billId, 'Bill');
    if (bill.paidAt) fail('ALREADY_PAID', 'This bill is already paid.');
    const tx = out(ctx, i.amountMinor, bill.name);
    if (i.amountMinor >= bill.amountMinor) bill.paidAt = tx.createdAt;
    else bill.amountMinor -= i.amountMinor;
    return tx;
  }),

  'schedule.create': op(false, z.strictObject({ title: text, beneficiaryId: ref.nullable(), amountMinor, frequency: z.enum(['once', 'weekly', 'biweekly', 'monthly']), next: date, remind: z.boolean() }), ({ hub, db, userId }, i) => {
    if (i.beneficiaryId) liveBeneficiary(db, userId, i.beneficiaryId);
    hub.schedules.push({ id: id(), ...i, paused: false });
  }),
  'schedule.toggle': op(false, z.strictObject({ scheduleId: ref }), ({ hub }, i) => { const s = find(hub.schedules, i.scheduleId, 'Payment'); s.paused = !s.paused; }),
  'schedule.remove': op(false, z.strictObject({ scheduleId: ref }), ({ hub }, i) => { hub.schedules = hub.schedules.filter((s) => s.id !== i.scheduleId); }),

  'subscription.toggle': op(false, z.strictObject({ subscriptionId: ref }), ({ hub }, i) => { const s = find(hub.subscriptions, i.subscriptionId, 'Subscription'); s.paused = !s.paused; }),
  'budget.category': op(false, z.strictObject({ category: z.enum(['food', 'transport', 'shopping', 'subscriptions', 'bills', 'other']), limitMinor: amountMinor }), ({ hub }, i) => { hub.budgets[i.category] = i.limitMinor; }),

  'bank.link': op(false, z.strictObject({ name: text, type: z.enum(['Current', 'Savings']), accountNumber: z.string().regex(/^\d{10}$/, 'Account number must be 10 digits.'), instant: z.boolean() }), ({ hub }, i) => {
    const last4 = i.accountNumber.slice(-4);
    if (hub.banks.some((b) => b.name === i.name && b.last4 === last4)) fail('DUPLICATE_BANK', 'That account is already linked.');
    // Manual links are verified with two small test amounts. They are fixed so the demo can show them.
    const bank = { id: id(), name: i.name, type: i.type, last4, status: i.instant ? 'instant' as const : 'verifying' as const, primary: !hub.banks.length, balanceMinor: 0, attempts: 3, deposits: i.instant ? null : [32, 45] };
    hub.banks.push(bank);
    return bank;
  }),
  'bank.verify': op(false, z.strictObject({ bankId: ref, first: z.number().int(), second: z.number().int() }), ({ hub }, i) => {
    const bank = find(hub.banks, i.bankId, 'Bank');
    if (!bank.deposits || bank.attempts <= 0) fail('NO_VERIFICATION', 'There is nothing to verify.');
    const ok = [i.first, i.second].sort().join() === [...bank.deposits!].sort().join();
    if (ok) { bank.status = 'instant'; bank.deposits = null; return { verified: true }; }
    bank.attempts -= 1;
    return { verified: false, attempts: bank.attempts };
  }),
  'bank.remove': op(false, z.strictObject({ bankId: ref }), ({ hub }, i) => {
    hub.banks = hub.banks.filter((b) => b.id !== i.bankId);
    if (hub.banks.length && !hub.banks.some((b) => b.primary)) hub.banks[0].primary = true;
  }),
  'bank.primary': op(false, z.strictObject({ bankId: ref }), ({ hub }, i) => { find(hub.banks, i.bankId, 'Bank'); hub.banks.forEach((b) => (b.primary = b.id === i.bankId)); }),
  'bank.reconnect': op(false, z.strictObject({ bankId: ref }), ({ hub }, i) => { find(hub.banks, i.bankId, 'Bank').status = 'instant'; }),

  'group.create': op(false, z.strictObject({ name: text, memberIds: z.array(ref).min(1).max(10) }), ({ hub, db, userId }, i) => {
    i.memberIds.forEach((m) => liveBeneficiary(db, userId, m));
    const group = { id: id(), name: i.name, memberIds: [...new Set(i.memberIds)], expenses: [], settlements: [], remindedAt: null };
    hub.groups.push(group);
    return group;
  }),
  'expense.add': op(false, z.strictObject({ groupId: ref, title: text, amountMinor, paidBy: ref, split: z.array(ref).min(1).max(11) }), ({ hub }, i) => {
    const group = find(hub.groups, i.groupId, 'Group');
    const members = new Set(['me', ...group.memberIds]);
    if (![i.paidBy, ...i.split].every((m) => members.has(m))) fail('NOT_A_MEMBER', 'Everyone on an expense must be in the group.');
    group.expenses.push({ id: id(), title: i.title, amountMinor: i.amountMinor, paidBy: i.paidBy, split: splitEvenly(i.amountMinor, [...new Set(i.split)]), createdAt: new Date().toISOString() });
  }),
  /** Pays what you owe, or simulates the member paying you. */
  'group.settle': op(true, z.strictObject({ groupId: ref, memberId: ref }), (ctx, i) => {
    const group = find(ctx.hub.groups, i.groupId, 'Group');
    const owed = balanceWith(group, i.memberId);
    if (owed === 0) fail('SETTLED', 'You are already settled up.');
    const who = ctx.db.beneficiaries.find((b) => b.id === i.memberId && b.userId === ctx.userId) ?? fail('NOT_A_MEMBER', 'Unknown member.');
    const tx = owed < 0 ? out(ctx, -owed, who.name, 'transfer', group.name) : into(ctx, owed, who.name, group.name);
    group.settlements.push({ memberId: i.memberId, amountMinor: owed });
    return tx;
  }),
  'group.remind': op(false, z.strictObject({ groupId: ref }), ({ hub, db, userId }, i) => {
    const group = find(hub.groups, i.groupId, 'Group');
    group.remindedAt = new Date().toISOString();
    notify(db, userId, 'request', 'Reminder sent', `We nudged everyone who owes you in ${group.name}.`);
  }),

  'pool.create': op(false, z.strictObject({ name: text, goalMinor: amountMinor, ends: date, showNames: z.boolean(), allowNotes: z.boolean() }), ({ hub }, i) => {
    const pool = { id: id(), ...i, contributions: [] };
    hub.pools.push(pool);
    return pool;
  }),
  'pool.chip': op(true, z.strictObject({ poolId: ref, amountMinor, note: z.string().trim().max(80) }), (ctx, i) => {
    const pool = find(ctx.hub.pools, i.poolId, 'Pool');
    const tx = out(ctx, i.amountMinor, pool.name, 'transfer', i.note);
    pool.contributions.push({ name: 'You', avatar: 'me', amountMinor: i.amountMinor, note: i.note });
    return tx;
  }),
  'gift.send': op(true, z.strictObject({ beneficiaryId: ref, amountMinor, message: z.string().trim().max(80) }), (ctx, i) => {
    const to = liveBeneficiary(ctx.db, ctx.userId, i.beneficiaryId);
    return ctx.pay({ direction: 'out', kind: 'transfer', category: 'transfer', amountMinor: i.amountMinor, title: `Gift for ${to.name.split(' ')[0]}`, note: i.message, beneficiaryId: to.id, avatar: to.avatar });
  }),
  'link.create': op(false, z.strictObject({ label: text, amountMinor }), ({ hub, db, userId }, i) => {
    const user = db.users.find((u) => u.id === userId)!;
    const link = { id: id(), ...i, slug: `${user.username}/${id().slice(0, 6)}`, paid: [] };
    hub.links.unshift(link);
    return link;
  }),

  'loan.borrow': op(true, z.strictObject({ amountMinor }), (ctx, i) => {
    if (i.amountMinor > 20_000_000) fail('LOAN_LIMIT', 'You can borrow up to ₦200,000.');
    if (ctx.hub.plans.some((p) => p.kind === 'loan' && p.paid < p.dueMinor.length)) fail('LOAN_OPEN', 'Repay your current loan first.');
    const tx = into(ctx, i.amountMinor, 'Finora short loan', 'Simulated');
    ctx.hub.plans.push({ id: id(), kind: 'loan', title: 'Short loan', totalMinor: i.amountMinor, dueMinor: [i.amountMinor + Math.round(i.amountMinor / 20)], paid: 0, transactionId: tx.id });
    return tx;
  }),
  'plan.create': op(true, z.strictObject({ transactionId: ref, payments: z.union([z.literal(4), z.literal(6), z.literal(12)]) }), (ctx, i) => {
    const source = ctx.db.transactions.find((t) => t.id === i.transactionId && t.userId === ctx.userId && t.direction === 'out') ?? fail('NOT_FOUND', 'Purchase not found.');
    if (source.kind !== 'card') fail('NOT_ELIGIBLE', 'Only card purchases can be split.');
    if (ctx.hub.plans.some((p) => p.transactionId === source.id)) fail('ALREADY_SPLIT', 'This purchase already has a plan.');
    const parts = Object.values(splitEvenly(source.amountMinor, Array.from({ length: i.payments }, (_, n) => String(n).padStart(2, '0'))));
    // The purchase is refunded now, less the first instalment.
    const tx = into(ctx, source.amountMinor - parts[0], `Pay over time · ${source.title}`);
    ctx.hub.plans.push({ id: id(), kind: 'later', title: source.title, totalMinor: source.amountMinor, dueMinor: parts, paid: 1, transactionId: source.id });
    return tx;
  }),
  'plan.pay': op(true, z.strictObject({ planId: ref }), (ctx, i) => {
    const plan = find(ctx.hub.plans, i.planId, 'Plan');
    if (plan.paid >= plan.dueMinor.length) fail('PAID_OFF', 'This plan is already paid off.');
    const tx = out(ctx, plan.dueMinor[plan.paid], `Repayment · ${plan.title}`);
    plan.paid += 1;
    return tx;
  }),

  'cashout': op(true, z.strictObject({ bankId: ref, amountMinor, instant: z.boolean() }), (ctx, i) => {
    const bank = find(ctx.hub.banks, i.bankId, 'Bank');
    if (bank.status !== 'instant') fail('BANK_UNAVAILABLE', 'Verify or reconnect this bank first.');
    const fee = i.instant ? Math.ceil(i.amountMinor / 100) : 0;
    const tx = out(ctx, i.amountMinor + fee, `Cash out to ${bank.name}`, 'transfer', fee ? `Includes ${naira(fee)} fee` : '');
    bank.balanceMinor += i.amountMinor;
    return tx;
  }),
  'convert': op(true, z.strictObject({ currency, amountMinor, direction: z.enum(['buy', 'sell']) }), (ctx, i) => {
    const rate = RATES[i.currency];
    if (i.direction === 'buy') {
      const units = Math.floor((i.amountMinor * 100) / rate);
      if (units <= 0) fail('TOO_SMALL', 'Amount is too small to convert.');
      const tx = out(ctx, i.amountMinor, `Converted to ${i.currency}`, 'other');
      ctx.hub.wallets[i.currency] += units;
      return tx;
    }
    // Selling: amountMinor is in the foreign currency's minor units.
    if (i.amountMinor > ctx.hub.wallets[i.currency]) fail('INSUFFICIENT_FUNDS', `Not enough ${i.currency}.`);
    const proceeds = Math.floor((i.amountMinor * rate) / 100);
    ctx.hub.wallets[i.currency] -= i.amountMinor;
    return into(ctx, proceeds, `Converted from ${i.currency}`);
  }),
  'abroad.send': op(true, z.strictObject({ name: text, iban: z.string().trim().min(8).max(34), currency, amountMinor }), (ctx, i) =>
    out(ctx, i.amountMinor + 750_000, `${i.name} (abroad)`, 'transfer', `${i.currency} ${(Math.floor((i.amountMinor * 100) / RATES[i.currency]) / 100).toFixed(2)} · includes ${naira(750_000)} fee`)),
  'check.deposit': op(true, z.strictObject({ amountMinor }), (ctx, i) => into(ctx, i.amountMinor, 'Cheque deposit', 'Simulated cheque')),

  'invest.buy': op(true, z.strictObject({ symbol, amountMinor }), (ctx, i) => {
    const stock = STOCKS[i.symbol];
    const micro = Math.floor((i.amountMinor * 1_000_000) / stock.priceMinor);
    if (micro <= 0) fail('TOO_SMALL', 'Amount is too small.');
    const tx = out(ctx, i.amountMinor, `Bought ${stock.name}`, 'other');
    let holding = ctx.hub.holdings.find((h) => h.symbol === i.symbol);
    if (!holding) ctx.hub.holdings.push((holding = { symbol: i.symbol, name: stock.name, microShares: 0, costMinor: 0 }));
    holding.microShares += micro;
    holding.costMinor += i.amountMinor;
    return tx;
  }),
  'invest.sell': op(true, z.strictObject({ symbol, amountMinor }), (ctx, i) => {
    const stock = STOCKS[i.symbol];
    const holding = ctx.hub.holdings.find((h) => h.symbol === i.symbol) ?? fail('NO_POSITION', 'You do not own this.');
    const value = Math.floor((holding.microShares * stock.priceMinor) / 1_000_000);
    if (i.amountMinor > value) fail('INSUFFICIENT_SHARES', `Your position is worth ${naira(value)}.`);
    const micro = i.amountMinor === value ? holding.microShares : Math.ceil((i.amountMinor * 1_000_000) / stock.priceMinor);
    holding.costMinor -= Math.round((holding.costMinor * micro) / holding.microShares);
    holding.microShares -= micro;
    ctx.hub.holdings = ctx.hub.holdings.filter((h) => h.microShares > 0);
    return into(ctx, i.amountMinor, `Sold ${stock.name}`);
  }),
  'invest.auto': op(false, z.strictObject({ plan: z.strictObject({ symbol, amountMinor, frequency: z.enum(['weekly', 'biweekly', 'monthly']) }).nullable() }), ({ hub }, i) => { hub.autoInvest = i.plan; }),

  'offer.add': op(false, z.strictObject({ offerId: ref }), ({ hub }, i) => { find(hub.offers, i.offerId, 'Offer').added = true; }),
  'points.redeem': op(true, z.strictObject({}), (ctx) => {
    if (ctx.hub.points < 100) fail('NOT_ENOUGH_POINTS', 'You need at least 100 points.');
    const tx = into(ctx, ctx.hub.points * 1000, 'Rewards cashback');
    ctx.hub.points = 0;
    return tx;
  }),
  'invite.send': op(false, z.strictObject({ name: text }), ({ hub }, i) => { hub.invites.push({ name: i.name, avatar: '', status: 'pending' }); }),
  'kyc.step': op(false, z.strictObject({ step: z.enum(['details', 'id', 'selfie']) }), ({ hub }, i) => { if (!hub.kyc.includes(i.step)) hub.kyc.push(i.step); }),
  'report.create': op(false, z.strictObject({ transactionId: ref, reason: text, details: z.string().trim().max(500) }), ({ hub, db, userId }, i) => {
    if (!db.transactions.some((t) => t.id === i.transactionId && t.userId === userId)) throw notFound('Transaction');
    hub.reports.push({ id: id(), ...i, createdAt: new Date().toISOString() });
    notify(db, userId, 'system', 'Report received', 'Simulated support will not contact you.');
  }),
  'fraud.resolve': op(false, z.strictObject({ itWasMe: z.boolean() }), ({ hub, db, userId }, i) => {
    hub.fraudAlert = i.itWasMe ? 'confirmed' : 'locked';
    if (!i.itWasMe) db.cards.filter((c) => c.userId === userId && c.status === 'active').forEach((c) => (c.status = 'frozen'));
  }),
  'account.close': op(false, z.strictObject({ reason: text }), ({ hub }, i) => { hub.closureRequested = i.reason; }),
};
export type OperationName = keyof typeof OPERATIONS;

export function contextFor(db: Database, userId: string, hub: Hub): Ctx {
  accountFor(db, userId);
  return {
    db, hub, userId,
    pay: (p) => {
      const tx = post(db, userId, { direction: 'out', kind: 'transfer', category: 'other', ...p });
      notify(db, userId, 'transfer', tx.direction === 'out' ? 'Payment made' : 'Money received', `${naira(tx.amountMinor)} · ${tx.title}`, tx.id);
      return tx;
    },
  };
}
