export type Direction = 'in' | 'out';
export type Category = 'transfer' | 'income' | 'topup' | 'food' | 'transport' | 'shopping' | 'subscriptions' | 'bills' | 'other';

export interface User {
  id: string; firstName: string; lastName: string; email: string; phone: string; username: string; avatar: string;
  preferences: { notifyTransfers: boolean; notifyRequests: boolean; notifyCards: boolean };
}
export interface Account { id: string; name: string; number: string; currency: 'NGN'; balanceMinor: number; monthlyBudgetMinor: number }
export interface Beneficiary { id: string; name: string; username: string; bankName: string; accountLast4: string; avatar: string; favorite: boolean; lastPaidAt: string | null }
export interface Transaction {
  id: string; reference: string; direction: Direction; kind: 'transfer' | 'deposit' | 'card' | 'request' | 'income'; category: Category;
  amountMinor: number; balanceAfterMinor: number; title: string; note: string; beneficiaryId: string | null; cardId: string | null;
  avatar: string | null; status: 'completed'; createdAt: string;
}
export interface TransactionDetail extends Transaction { counterparty: string | null; cardLast4: string | null }
export interface TransactionPage { items: Transaction[]; total: number; nextOffset: number | null }
export interface TransactionFilters { direction?: Direction; category?: Category; q?: string; from?: string; to?: string; cardId?: string; sort?: 'newest' | 'oldest' | 'amount'; min?: number; max?: number }
export interface PaymentRequest { id: string; reference: string; amountMinor: number; note: string; status: 'pending' | 'paid' | 'cancelled'; createdAt: string; name: string; avatar: string }
export interface Card {
  id: string; label: string; holder: string; last4: string; expiry: string; status: 'active' | 'frozen';
  monthlyLimitMinor: number; perTransactionLimitMinor: number; spentThisMonthMinor: number; color?: 'black' | 'white' | 'orange' | 'grey';
}
export interface Analytics {
  month: string; previousMonth: string; elapsedDays: number; daysInMonth: number; spentMinor: number; incomeMinor: number; netMinor: number;
  budgetMinor: number; changePercent: number | null; dailyAverageMinor: number; projectedMinor: number;
  series: { current: number[]; previous: number[] };
  categories: { category: Category; amountMinor: number; sharePercent: number; changePercent: number | null }[];
}
export interface AppNotification { id: string; title: string; body: string; type: string; transactionId: string | null; read: boolean; createdAt: string }

// Mirrors server/src/types/features.ts
export interface Goal { id: string; name: string; icon: string; targetMinor: number; savedMinor: number }
export interface Bill { id: string; name: string; icon: string; account: string; amountMinor: number; due: string; autopay: boolean; paidAt: string | null }
export interface Schedule { id: string; title: string; beneficiaryId: string | null; amountMinor: number; frequency: 'once' | 'weekly' | 'biweekly' | 'monthly'; next: string; paused: boolean; remind: boolean }
export interface Subscription { id: string; name: string; icon: string; amountMinor: number; previousMinor: number | null; renews: string; paused: boolean }
export interface Bank { id: string; name: string; type: string; last4: string; status: 'instant' | 'verifying' | 'reconnect'; primary: boolean; balanceMinor: number; attempts: number; deposits: number[] | null }
export interface Holding { symbol: string; name: string; microShares: number; costMinor: number }
export interface Group { id: string; name: string; memberIds: string[]; expenses: Expense[]; settlements: { memberId: string; amountMinor: number }[]; remindedAt: string | null }
export interface Expense { id: string; title: string; amountMinor: number; paidBy: string; split: Record<string, number>; createdAt: string }
export interface Pool { id: string; name: string; goalMinor: number; ends: string; showNames: boolean; allowNotes: boolean; contributions: { name: string; avatar: string; amountMinor: number; note: string }[] }
export interface Plan { id: string; title: string; totalMinor: number; dueMinor: number[]; paid: number; kind: 'loan' | 'later'; transactionId: string | null }
export interface PayLink { id: string; label: string; amountMinor: number; slug: string; paid: { name: string; amountMinor: number }[] }

export interface Hub {
  flags: Record<string, boolean>;
  cardMonthlyRoundup: number;
  goals: Goal[];
  bills: Bill[];
  schedules: Schedule[];
  subscriptions: Subscription[];
  budgets: Record<string, number>;
  banks: Bank[];
  wallets: { USD: number; GBP: number; EUR: number };
  holdings: Holding[];
  autoInvest: { symbol: string; amountMinor: number; frequency: string } | null;
  groups: Group[];
  pools: Pool[];
  plans: Plan[];
  links: PayLink[];
  points: number;
  offers: { id: string; title: string; detail: string; added: boolean }[];
  invites: { name: string; avatar: string; status: 'joined' | 'pending' }[];
  roundups: { id: string; title: string; amountMinor: number; createdAt: string }[];
  kyc: string[];
  reports: { id: string; transactionId: string; reason: string; details: string; createdAt: string }[];
  fraudAlert: 'open' | 'confirmed' | 'locked';
  closureRequested: string | null;
}
export type HubView = Omit<Hub, 'groups'> & {
  groups: (Group & { balances: Record<string, number> })[];
  stocks: Record<string, { name: string; priceMinor: number; change: number }>;
  rates: Record<'USD' | 'GBP' | 'EUR', number>;
};
