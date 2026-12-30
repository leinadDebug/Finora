const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const monthName = (key: string) => MONTHS[Number(key.slice(5, 7)) - 1];
export const shortMonth = (key: string) => monthName(key).slice(0, 3);
export const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const shortDate = (d: Date) => `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`;
export function time(d: Date) {
  const h = d.getHours();
  return `${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}
export function dayLabel(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  if (isoDay(d) === isoDay(today)) return 'Today';
  if (isoDay(d) === isoDay(yesterday)) return 'Yesterday';
  return d.getFullYear() === today.getFullYear() ? shortDate(d) : `${shortDate(d)} ${d.getFullYear()}`;
}
/** "8:12 AM" today, otherwise "Yesterday" / "12 Dec". */
export const when = (iso: string) => (dayLabel(iso) === 'Today' ? time(new Date(iso)) : dayLabel(iso));
export const fullDate = (iso: string) => {
  const d = new Date(iso);
  return `${shortDate(d)} ${d.getFullYear()}, ${time(d)}`;
};
export const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};

/** "2026-12-29" -> "29 Dec". */
export const dueLabel = (iso: string) => shortDate(new Date(`${iso}T12:00`));
export const inDays = (n: number) => isoDay(new Date(Date.now() + n * 86_400_000));
