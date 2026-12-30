import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';

export const id = () => randomUUID();
export const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');
export const newToken = () => randomBytes(32).toString('base64url');

export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  return `${salt.toString('hex')}:${scryptSync(password, salt, 32).toString('hex')}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(':');
  const expected = Buffer.from(hash, 'hex');
  return timingSafeEqual(expected, scryptSync(password, Buffer.from(salt, 'hex'), expected.length));
}

/** e.g. FNR-261223-7F3A9C1B. Uniqueness is re-checked against existing records by the caller. */
export function newReference(prefix: string, now: Date, taken: Set<string>): string {
  const day = now.toISOString().slice(2, 10).replaceAll('-', '');
  let reference: string;
  do reference = `${prefix}-${day}-${randomBytes(4).toString('hex').toUpperCase()}`;
  while (taken.has(reference));
  return reference;
}
