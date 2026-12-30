// Finora reports in West Africa Time (UTC+1, no daylight saving).
const OFFSET = 60 * 60 * 1000;

export function localParts(date: Date) {
  const d = new Date(date.getTime() + OFFSET);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth(), day: d.getUTCDate() };
}
export const monthKey = (date: Date) => new Date(date.getTime() + OFFSET).toISOString().slice(0, 7);
export const localDay = (date: Date) => new Date(date.getTime() + OFFSET).toISOString().slice(0, 10);
export const daysInMonth = (year: number, month: number) => new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
export const localDate = (year: number, month: number, day: number, hour = 0, minute = 0) =>
  new Date(Date.UTC(year, month, day, hour, minute) - OFFSET);
export function previousMonthKey(key: string): string {
  const [y, m] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 7);
}
