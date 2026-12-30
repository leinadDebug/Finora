/** All amounts are integer kobo. No floating-point arithmetic is used on money. */
const group = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

export function moneyParts(minor: number) {
  const abs = Math.abs(minor);
  const kobo = abs % 100;
  return { whole: group((abs - kobo) / 100), fraction: String(kobo).padStart(2, '0') };
}
export function formatNaira(minor: number, { sign = false, decimals = true } = {}) {
  const { whole, fraction } = moneyParts(minor);
  const prefix = minor < 0 ? '−' : sign && minor > 0 ? '+' : '';
  return `${prefix}₦${whole}${decimals ? `.${fraction}` : ''}`;
}
/** ₦1.2m / ₦450k, for chart axes. */
export function compactNaira(minor: number) {
  const naira = minor / 100;
  if (naira >= 1_000_000) return `₦${+(naira / 1_000_000).toFixed(1)}m`;
  if (naira >= 1_000) return `₦${Math.round(naira / 1_000)}k`;
  return `₦${Math.round(naira)}`;
}
/** Keypad / text input ("1200.5") to kobo (120050). Returns 0 for anything invalid. */
export function toMinor(input: string): number {
  const match = /^(\d{0,9})(?:\.(\d{0,2}))?$/.exec(input.replace(/,/g, ''));
  if (!match) return 0;
  return Number(match[1] || '0') * 100 + Number((match[2] ?? '').padEnd(2, '0'));
}
export function pressKey(value: string, key: string): string {
  if (key === 'del') return value.slice(0, -1);
  if (key === '.') return value.includes('.') ? value : `${value || '0'}.`;
  const next = value === '0' ? key : value + key;
  return /^\d{0,8}(\.\d{0,2})?$/.test(next) ? next : value;
}

/** Foreign currency minor units, e.g. formatFx(12050, 'USD') -> "$120.50". */
export function formatFx(minor: number, currency: 'USD' | 'GBP' | 'EUR') {
  const { whole, fraction } = moneyParts(minor);
  return `${{ USD: '$', GBP: '£', EUR: '€' }[currency]}${whole}.${fraction}`;
}
