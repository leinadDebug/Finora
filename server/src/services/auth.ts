import type { JsonRepository } from '../repositories/jsonRepository';
import type { Database, User } from '../types/domain';
import { AppError } from '../utils/errors';
import { hashPassword, id, newToken, sha256, verifyPassword } from '../utils/security';

export const publicUser = ({ passwordHash: _omit, ...user }: User) => user;

function openSession(db: Database, userId: string, days: number): string {
  const token = newToken();
  const now = Date.now();
  db.sessions = db.sessions.filter((s) => Date.parse(s.expiresAt) > now);
  db.sessions.push({ tokenHash: sha256(token), userId, createdAt: new Date(now).toISOString(), expiresAt: new Date(now + days * 86_400_000).toISOString() });
  return token;
}

// Verified against even when the email is unknown, so timing does not reveal which accounts exist.
const DUMMY_HASH = hashPassword('not-a-real-password');

export function login(repo: JsonRepository, email: string, password: string, days: number) {
  return repo.transaction((db) => {
    const user = db.users.find((u) => u.email === email);
    const ok = verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !ok) throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
    return { token: openSession(db, user.id, days), user: publicUser(user) };
  });
}

export function register(repo: JsonRepository, input: { firstName: string; lastName: string; email: string; password: string }, days: number) {
  return repo.transaction((db) => {
    if (db.users.some((u) => u.email === input.email)) throw new AppError(409, 'EMAIL_TAKEN', 'That email is already registered.');
    const userId = id();
    const base = input.firstName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'user';
    let username = base.padEnd(3, '0');
    for (let n = 2; db.users.some((u) => u.username === username); n++) username = `${base}${n}`;
    const user: User = {
      id: userId, firstName: input.firstName, lastName: input.lastName, email: input.email, username, phone: '', avatar: 'me',
      passwordHash: hashPassword(input.password),
      preferences: { notifyTransfers: true, notifyRequests: true, notifyCards: true },
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);
    const starting = 25_000_000; // ₦250,000 test funds
    db.accounts.push({
      id: id(), userId, name: 'Naira account', number: `90${Math.floor(10_000_000 + Math.random() * 89_999_999)}`, currency: 'NGN',
      openingBalanceMinor: starting, balanceMinor: starting, monthlyBudgetMinor: 20_000_000,
    });
    return { token: openSession(db, userId, days), user: publicUser(user) };
  });
}

export function authenticate(repo: JsonRepository, token: string): string | null {
  const hash = sha256(token);
  return repo.read((db) => db.sessions.find((s) => s.tokenHash === hash && Date.parse(s.expiresAt) > Date.now())?.userId ?? null);
}

export const logout = (repo: JsonRepository, token: string) =>
  repo.transaction((db) => void (db.sessions = db.sessions.filter((s) => s.tokenHash !== sha256(token))));

export const logoutOthers = (repo: JsonRepository, userId: string, token: string) =>
  repo.transaction((db) => {
    const before = db.sessions.length;
    db.sessions = db.sessions.filter((s) => s.userId !== userId || s.tokenHash === sha256(token));
    return { revoked: before - db.sessions.length };
  });

export const changePassword = (repo: JsonRepository, userId: string, token: string, current: string, next: string) =>
  repo.transaction((db) => {
    const user = db.users.find((u) => u.id === userId)!;
    if (!verifyPassword(current, user.passwordHash)) throw new AppError(400, 'WRONG_PASSWORD', 'Your current password is incorrect.');
    user.passwordHash = hashPassword(next);
    db.sessions = db.sessions.filter((s) => s.userId !== userId || s.tokenHash === sha256(token));
  });
