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
  userId: string;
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
