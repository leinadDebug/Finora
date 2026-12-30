import type { Database, Notification, Preferences } from '../types/domain';
import { id } from '../utils/security';

const PREF: Record<Notification['type'], keyof Preferences | null> = {
  transfer: 'notifyTransfers', request: 'notifyRequests', card: 'notifyCards', system: null,
};

export function notify(db: Database, userId: string, type: Notification['type'], title: string, body: string, transactionId: string | null = null) {
  const pref = PREF[type];
  const user = db.users.find((u) => u.id === userId);
  if (pref && user && !user.preferences[pref]) return;
  db.notifications.push({ id: id(), userId, type, title, body, transactionId, read: false, createdAt: new Date().toISOString() });
}

export const naira = (minor: number) =>
  `₦${Math.floor(minor / 100).toLocaleString('en-NG')}.${String(minor % 100).padStart(2, '0')}`;
