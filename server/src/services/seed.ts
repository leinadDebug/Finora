import { emptyDatabase, type Category, type Database, type TransactionKind } from '../types/domain';
import { hashPassword, id } from '../utils/security';
import { daysInMonth, localDate, localParts } from '../utils/time';

export const DEMO = { email: 'demo@finora.app', password: 'FinoraDemo2026!' };
const TARGET_BALANCE = 245_608_000; // ₦2,456,080.00

const PEOPLE = [
  ['rachel', 'Rachel Okafor', 'rachelo', 'GTBank', '2041'],
  ['musa', 'Musa Ibrahim', 'musa.i', 'Access Bank', '7718'],
  ['jenna', 'Jennifer Eze', 'jenna.e', 'Zenith Bank', '0932'],
  ['chris', 'Chidi Nwosu', 'chidin', 'Kuda', '5564'],
  ['katie', 'Kemi Adebayo', 'kemiade', 'First Bank', '3307'],
  ['tunde', 'Tunde Bello', 'tundeb', 'UBA', '8120'],
  ['amara', 'Amara Obi', 'amarao', 'Moniepoint', '4476'],
] as const;

type Row = { day: number; time: [number, number]; title: string; category: Category; kind: TransactionKind; naira: number; person?: string; note?: string; card?: boolean };

/** Recurring monthly pattern. Negative naira = money out. */
const PATTERN: Row[] = [
  { day: 1, time: [7, 30], title: 'Salary · Northwind Studio', category: 'income', kind: 'income', naira: 850_000 },
  { day: 1, time: [12, 5], title: 'Netflix', category: 'subscriptions', kind: 'card', naira: -7_000, card: true },
  { day: 2, time: [18, 40], title: 'Shoprite', category: 'shopping', kind: 'card', naira: -48_350, card: true },
  { day: 3, time: [8, 12], title: 'Cafe Neo', category: 'food', kind: 'card', naira: -6_500, card: true },
  { day: 4, time: [9, 0], title: 'IKEDC Electricity', category: 'bills', kind: 'card', naira: -30_000, card: true },
  { day: 5, time: [13, 20], title: 'Chicken Republic', category: 'food', kind: 'card', naira: -8_900, card: true },
  { day: 6, time: [19, 2], title: 'Bolt', category: 'transport', kind: 'card', naira: -5_400, card: true },
  { day: 7, time: [11, 45], title: 'Spotify', category: 'subscriptions', kind: 'card', naira: -1_900, card: true },
  { day: 8, time: [15, 30], title: 'Jumia', category: 'shopping', kind: 'card', naira: -62_500, card: true },
  { day: 9, time: [7, 50], title: 'Uber', category: 'transport', kind: 'card', naira: -7_800, card: true },
  { day: 11, time: [20, 15], title: 'Chidi Nwosu', category: 'transfer', kind: 'transfer', naira: -25_000, person: 'chris', note: 'Football subs' },
  { day: 12, time: [13, 5], title: 'The Place', category: 'food', kind: 'card', naira: -11_200, card: true },
  { day: 14, time: [10, 30], title: 'MTN data bundle', category: 'bills', kind: 'card', naira: -16_000, card: true },
  { day: 15, time: [17, 10], title: 'TotalEnergies', category: 'transport', kind: 'card', naira: -35_000, card: true },
  { day: 16, time: [14, 0], title: 'Ebeano Supermarket', category: 'shopping', kind: 'card', naira: -27_650, card: true },
  { day: 18, time: [9, 25], title: 'Musa Ibrahim', category: 'transfer', kind: 'request', naira: 45_000, person: 'musa', note: 'Shared rent' },
  { day: 19, time: [8, 5], title: 'Cafe Neo', category: 'food', kind: 'card', naira: -5_800, card: true },
  { day: 21, time: [16, 45], title: 'Filmhouse Cinemas', category: 'other', kind: 'card', naira: -12_000, card: true },
  { day: 23, time: [8, 12], title: 'Cafe Neo', category: 'food', kind: 'card', naira: -6_500, card: true },
  { day: 23, time: [8, 40], title: 'Rachel Okafor', category: 'transfer', kind: 'request', naira: 120_000, person: 'rachel', note: 'Dinner split' },
  { day: 26, time: [18, 20], title: 'Kemi Adebayo', category: 'transfer', kind: 'transfer', naira: -40_000, person: 'katie', note: 'Gift' },
  { day: 27, time: [12, 0], title: 'Shoprite', category: 'shopping', kind: 'card', naira: -33_400, card: true },
];

export function seedDatabase(now = new Date()): Database {
  const db = emptyDatabase();
  const userId = 'user-demo';
  const accountId = 'account-demo';
  const cardId = 'card-demo';
  db.users.push({
    id: userId, firstName: 'Divan', lastName: 'Raj', email: DEMO.email, phone: '+234 803 555 0142', username: 'divan', avatar: 'me',
    passwordHash: hashPassword(DEMO.password),
    preferences: { notifyTransfers: true, notifyRequests: true, notifyCards: true },
    createdAt: now.toISOString(),
  });
  PEOPLE.forEach(([avatar, name, username, bankName, accountLast4], i) =>
    db.beneficiaries.push({ id: `ben-${avatar}`, userId, name, username, bankName, accountLast4, avatar, favorite: i < 5, lastPaidAt: null, deletedAt: null }),
  );

  const today = localParts(now);
  const rows: Array<Row & { at: Date }> = [];
  for (const back of [2, 1, 0]) {
    const anchor = new Date(Date.UTC(today.year, today.month - back, 1));
    const year = anchor.getUTCFullYear();
    const month = anchor.getUTCMonth();
    for (const row of PATTERN) {
      const at = localDate(year, month, Math.min(row.day, daysInMonth(year, month)), ...row.time);
      if (at > now) continue;
      // Older months spend a little more, so this month reads as an improvement.
      const scale = back > 0 && row.naira < 0 ? 100 + 12 * back : 100;
      rows.push({ ...row, naira: Math.round((row.naira * scale) / 100), at });
    }
  }
  rows.sort((a, b) => a.at.getTime() - b.at.getTime());

  const net = rows.reduce((sum, r) => sum + r.naira * 100, 0);
  let balance = TARGET_BALANCE - net;
  db.accounts.push({
    id: accountId, userId, name: 'Naira account', number: '9035550142', currency: 'NGN',
    openingBalanceMinor: balance, balanceMinor: TARGET_BALANCE, monthlyBudgetMinor: 45_000_000,
  });
  rows.forEach((r, i) => {
    balance += r.naira * 100;
    const ben = r.person ? db.beneficiaries.find((b) => b.id === `ben-${r.person}`)! : null;
    if (ben && r.naira < 0) ben.lastPaidAt = r.at.toISOString();
    db.transactions.push({
      id: id(), userId, accountId, reference: `FNR-${r.at.toISOString().slice(2, 10).replaceAll('-', '')}-S${String(i).padStart(5, '0')}`,
      direction: r.naira > 0 ? 'in' : 'out', kind: r.kind, category: r.category, amountMinor: Math.abs(r.naira) * 100,
      balanceAfterMinor: balance, title: r.title, note: r.note ?? '', beneficiaryId: ben?.id ?? null,
      cardId: r.card ? cardId : null, avatar: ben?.avatar ?? null, status: 'completed', createdAt: r.at.toISOString(),
    });
  });

  db.cards.push({
    id: cardId, userId, accountId, label: 'Everyday', holder: 'Divan Raj', last4: '4821', expiry: '09/29', status: 'active',
    monthlyLimitMinor: 60_000_000, perTransactionLimitMinor: 20_000_000, createdAt: now.toISOString(),
  });
  db.paymentRequests.push({
    id: 'req-demo', userId, beneficiaryId: 'ben-jenna', reference: 'REQ-DEMO-0001', amountMinor: 1_850_000, note: 'Lunch at Nok',
    status: 'pending', transactionId: null, createdAt: now.toISOString(),
  });
  db.notifications.push({
    id: id(), userId, type: 'system', title: 'Welcome to Finora', body: 'This is a demo account. All money here is simulated.',
    transactionId: null, read: false, createdAt: now.toISOString(),
  });
  return db;
}
