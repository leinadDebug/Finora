import type { Database } from '../types/domain';
import type { Hub } from '../types/features';
import { id } from '../utils/security';

const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
const N = (naira: number) => naira * 100;

/** Starting state. The demo user gets sample data; new accounts start empty. */
export function newHub(userId: string): Hub {
  const demo = userId === 'user-demo';
  const hub: Hub = {
    userId,
    flags: { online: true, contactless: true, abroad: false, loginAlerts: false, twoStep: true, roundups: demo, paycheck: false, offers: false, news: false, moneyIn: true },
    cardMonthlyRoundup: 0,
    goals: [], bills: [], schedules: [], subscriptions: [], budgets: {}, banks: [], wallets: { USD: 0, GBP: 0, EUR: 0 },
    holdings: [], autoInvest: null, groups: [], pools: [], plans: [], links: [], points: 0, offers: [], invites: [], roundups: [],
    kyc: [], reports: [], fraudAlert: 'open', closureRequested: null,
  };
  if (!demo) return hub;
  hub.goals = [
    { id: 'goal-japan', name: 'Japan in April', icon: 'plane', targetMinor: N(2_500_000), savedMinor: N(875_000) },
    { id: 'goal-laptop', name: 'New laptop', icon: 'laptop', targetMinor: N(1_200_000), savedMinor: N(744_000) },
    { id: 'goal-emergency', name: 'Emergency fund', icon: 'shield', targetMinor: N(3_000_000), savedMinor: N(2_560_000) },
  ];
  hub.bills = [
    { id: 'bill-power', name: 'IKEDC Electricity', icon: 'zap', account: 'Meter •••• 2290', amountMinor: N(43_200), due: day(3), autopay: false, paidAt: null },
    { id: 'bill-net', name: 'Spectranet', icon: 'wifi', account: 'Home fibre', amountMinor: N(32_000), due: day(5), autopay: true, paidAt: null },
    { id: 'bill-rent', name: 'Rent · Apartment 4B', icon: 'house', account: 'Lekki Homes Ltd', amountMinor: N(450_000), due: day(12), autopay: true, paidAt: null },
    { id: 'bill-tv', name: 'DStv Premium', icon: 'tv', account: 'Decoder •••• 0917', amountMinor: N(44_500), due: day(16), autopay: false, paidAt: null },
  ];
  hub.schedules = [
    { id: 'sch-rent', title: 'Rent · Apartment 4B', beneficiaryId: null, amountMinor: N(450_000), frequency: 'monthly', next: day(12), paused: false, remind: true },
    { id: 'sch-gym', title: 'Rachel Okafor', beneficiaryId: 'ben-rachel', amountMinor: N(15_000), frequency: 'monthly', next: day(14), paused: false, remind: false },
  ];
  hub.subscriptions = [
    { id: 'sub-spotify', name: 'Spotify', icon: 'music', amountMinor: N(1_900), previousMinor: null, renews: day(4), paused: false },
    { id: 'sub-netflix', name: 'Netflix', icon: 'film', amountMinor: N(8_500), previousMinor: N(7_000), renews: day(6), paused: false },
    { id: 'sub-icloud', name: 'iCloud+', icon: 'cloud', amountMinor: N(1_100), previousMinor: null, renews: day(9), paused: false },
    { id: 'sub-gym', name: 'iFitness', icon: 'heart', amountMinor: N(25_000), previousMinor: null, renews: day(11), paused: false },
  ];
  hub.budgets = { food: N(100_000), shopping: N(120_000), transport: N(80_000), subscriptions: N(30_000) };
  hub.banks = [
    { id: 'bank-gtb', name: 'GTBank', type: 'Current', last4: '4821', status: 'instant', primary: true, balanceMinor: N(1_824_050), attempts: 3, deposits: null },
    { id: 'bank-access', name: 'Access Bank', type: 'Savings', last4: '2210', status: 'instant', primary: false, balanceMinor: N(145_000), attempts: 3, deposits: null },
    { id: 'bank-zenith', name: 'Zenith Bank', type: 'Savings', last4: '7734', status: 'reconnect', primary: false, balanceMinor: N(62_400), attempts: 3, deposits: null },
  ];
  hub.wallets = { USD: 25_000, GBP: 12_000, EUR: 0 };
  hub.holdings = [
    { symbol: 'AAPL', name: 'Apple', microShares: 1_200_000, costMinor: N(372_000) },
    { symbol: 'NVDA', name: 'Nvidia', microShares: 3_000_000, costMinor: N(590_000) },
    { symbol: 'VOO', name: 'Vanguard S&P 500 ETF', microShares: 640_000, costMinor: N(505_000) },
    { symbol: 'TSLA', name: 'Tesla', microShares: 400_000, costMinor: N(214_000) },
  ];
  const dinner = { id: 'exp-1', title: 'Apartment in Alfama', amountMinor: N(128_000), paidBy: 'me', split: { me: N(32_000), 'ben-rachel': N(32_000), 'ben-musa': N(32_000), 'ben-jenna': N(32_000) }, createdAt: new Date().toISOString() };
  hub.groups = [
    { id: 'grp-trip', name: 'Lagoon trip', memberIds: ['ben-rachel', 'ben-musa', 'ben-jenna'], expenses: [dinner], settlements: [{ memberId: 'ben-jenna', amountMinor: N(32_000) }], remindedAt: null },
    { id: 'grp-flat', name: 'Apartment 4B', memberIds: ['ben-jenna', 'ben-chris'], settlements: [], remindedAt: null,
      expenses: [{ id: 'exp-2', title: 'Internet and groceries', amountMinor: N(63_000), paidBy: 'ben-jenna', split: { me: N(21_000), 'ben-jenna': N(21_000), 'ben-chris': N(21_000) }, createdAt: new Date().toISOString() }] },
  ];
  hub.pools = [{ id: 'pool-katie', name: 'Kemi’s birthday gift', goalMinor: N(150_000), ends: day(7), showNames: true, allowNotes: true, contributions: [
    { name: 'Rachel Okafor', avatar: 'rachel', amountMinor: N(50_000), note: 'Happy birthday!' },
    { name: 'Chidi Nwosu', avatar: 'chris', amountMinor: N(30_000), note: 'For the good stuff' },
    { name: 'Musa Ibrahim', avatar: 'musa', amountMinor: N(28_000), note: '' },
  ] }];
  hub.links = [{ id: 'link-yoga', label: 'Yoga class · Saturday', amountMinor: N(12_000), slug: 'divan/yoga', paid: [{ name: 'Jennifer Eze', amountMinor: N(12_000) }, { name: 'Chidi Nwosu', amountMinor: N(12_000) }] }];
  hub.points = 2480;
  hub.offers = [
    { id: 'off-cafe', title: 'Cafe Neo', detail: '10% back · ends soon', added: false },
    { id: 'off-bolt', title: 'Bolt', detail: '₦1,000 off your next 3 rides', added: false },
    { id: 'off-jumia', title: 'Jumia', detail: '5% back on orders over ₦30,000', added: false },
  ];
  hub.invites = [{ name: 'Jennifer Eze', avatar: 'jenna', status: 'joined' }, { name: 'Chidi Nwosu', avatar: 'chris', status: 'joined' }, { name: 'Tunde Bello', avatar: 'tunde', status: 'pending' }];
  hub.roundups = [{ id: id(), title: 'Cafe Neo', amountMinor: N(500), createdAt: new Date().toISOString() }];
  hub.kyc = ['details'];
  return hub;
}

/** Call inside a transaction; creates the user's hub on first use. */
export function hubFor(db: Database, userId: string): Hub {
  let hub = db.hubs.find((h) => h.userId === userId);
  if (!hub) db.hubs.push((hub = newHub(userId)));
  return hub;
}
