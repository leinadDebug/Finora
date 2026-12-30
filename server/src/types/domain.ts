import type { Hub } from './features';

export type Direction = 'in' | 'out';
export const CATEGORIES = [
  'transfer', 'income', 'topup', 'food', 'transport', 'shopping', 'subscriptions', 'bills', 'other',
] as const;
export type Category = (typeof CATEGORIES)[number];
export type TransactionKind = 'transfer' | 'deposit' | 'card' | 'request' | 'income';

export interface Preferences {
  notifyTransfers: boolean;
  notifyRequests: boolean;
  notifyCards: boolean;
}

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  username: string;
  avatar: string;
  passwordHash: string;
  preferences: Preferences;
  createdAt: string;
}

export interface Session {
  tokenHash: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
}

export interface Account {
  id: string;
  userId: string;
  name: string;
  number: string;
  currency: 'NGN';
  openingBalanceMinor: number;
  balanceMinor: number;
  monthlyBudgetMinor: number;
}

export interface Beneficiary {
  id: string;
  userId: string;
  name: string;
  username: string;
  bankName: string;
  accountLast4: string;
  avatar: string;
  favorite: boolean;
  lastPaidAt: string | null;
  deletedAt: string | null;
}

export interface Transaction {
  id: string;
  userId: string;
  accountId: string;
  reference: string;
  direction: Direction;
  kind: TransactionKind;
  category: Category;
  amountMinor: number;
  balanceAfterMinor: number;
  title: string;
  note: string;
  beneficiaryId: string | null;
  cardId: string | null;
  avatar: string | null;
  status: 'completed';
  createdAt: string;
}

export interface PaymentRequest {
  id: string;
  userId: string;
  beneficiaryId: string;
  reference: string;
  amountMinor: number;
  note: string;
  status: 'pending' | 'paid' | 'cancelled';
  transactionId: string | null;
  createdAt: string;
}

export interface Card {
  id: string;
  userId: string;
  accountId: string;
  label: string;
  holder: string;
  last4: string;
  expiry: string;
  color?: 'black' | 'white' | 'orange' | 'grey';
  status: 'active' | 'frozen' | 'cancelled';
  monthlyLimitMinor: number;
  perTransactionLimitMinor: number;
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  body: string;
  type: 'transfer' | 'request' | 'card' | 'system';
  transactionId: string | null;
  read: boolean;
  createdAt: string;
}

export interface IdempotencyRecord {
  userId: string;
  key: string;
  fingerprint: string;
  resourceId: string;
  createdAt: string;
}

export interface Database {
  version: 1;
  users: User[];
  sessions: Session[];
  accounts: Account[];
  beneficiaries: Beneficiary[];
  transactions: Transaction[];
  paymentRequests: PaymentRequest[];
  cards: Card[];
  notifications: Notification[];
  idempotency: IdempotencyRecord[];
  /** Per-user state for savings, bills, groups and the other money features. */
  hubs: Hub[];
}

export const emptyDatabase = (): Database => ({
  version: 1, users: [], sessions: [], accounts: [], beneficiaries: [], transactions: [],
  paymentRequests: [], cards: [], notifications: [], idempotency: [], hubs: [],
});
