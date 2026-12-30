import type { Category, Database, Transaction } from '../types/domain';
import { daysInMonth, localParts, monthKey, previousMonthKey } from '../utils/time';
import { accountFor } from './ledger';

const total = (list: Transaction[]) => list.reduce((sum, t) => sum + t.amountMinor, 0);
/** Percent change, or null when there is nothing to compare against. */
const change = (now: number, before: number) => (before === 0 ? null : Math.round(((now - before) / before) * 100));

export function spendingAnalytics(db: Database, userId: string, month?: string, now = new Date()) {
  const current = monthKey(now);
  const key = month ?? current;
  const previousKey = previousMonthKey(key);
  const [year, m] = key.split('-').map(Number);
  const [py, pm] = previousKey.split('-').map(Number);
  const length = daysInMonth(year, m - 1);
  // For the running month compare like with like: same number of elapsed days.
  const elapsed = key === current ? localParts(now).day : length;

  const mine = db.transactions.filter((t) => t.userId === userId);
  const inMonth = (k: string) => mine.filter((t) => monthKey(new Date(t.createdAt)) === k);
  const dayOf = (t: Transaction) => localParts(new Date(t.createdAt)).day;
  const out = inMonth(key).filter((t) => t.direction === 'out');
  const prevOut = inMonth(previousKey).filter((t) => t.direction === 'out');
  const prevToDate = prevOut.filter((t) => dayOf(t) <= elapsed);

  const cumulative = (list: Transaction[], days: number) => {
    const daily = new Array<number>(days).fill(0);
    for (const t of list) daily[dayOf(t) - 1] += t.amountMinor;
    let running = 0;
    return daily.map((v) => (running += v));
  };

  const spentMinor = total(out);
  const categories = [...new Set(out.map((t) => t.category))]
    .map((category: Category) => {
      const amountMinor = total(out.filter((t) => t.category === category));
      return {
        category,
        amountMinor,
        sharePercent: spentMinor ? Math.round((amountMinor / spentMinor) * 100) : 0,
        changePercent: change(amountMinor, total(prevToDate.filter((t) => t.category === category))),
      };
    })
    .sort((a, b) => b.amountMinor - a.amountMinor);

  const incomeMinor = total(inMonth(key).filter((t) => t.direction === 'in'));
  return {
    month: key,
    previousMonth: previousKey,
    elapsedDays: elapsed,
    daysInMonth: length,
    spentMinor,
    incomeMinor,
    netMinor: incomeMinor - spentMinor,
    budgetMinor: accountFor(db, userId).monthlyBudgetMinor,
    changePercent: change(spentMinor, total(prevToDate)),
    dailyAverageMinor: Math.round(spentMinor / elapsed),
    projectedMinor: Math.round((spentMinor / elapsed) * length),
    series: {
      current: cumulative(out, length).slice(0, elapsed),
      previous: cumulative(prevOut, daysInMonth(py, pm - 1)),
    },
    categories,
  };
}
