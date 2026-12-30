import { z } from 'zod';
import { CATEGORIES } from '../types/domain';

/** Integer kobo only. Upper bound ₦10,000,000 per operation. */
export const amountMinor = z.number().int('Amount must be a whole number of kobo.').positive('Enter an amount.').max(1_000_000_000, 'Amount exceeds the ₦10,000,000 limit.');
const note = z.string().trim().max(80).default('');
const password = z.string().min(8, 'Use at least 8 characters.').max(100);
const name = z.string().trim().min(1).max(40);
const username = z.string().trim().toLowerCase().regex(/^[a-z0-9._]{3,20}$/, '3–20 letters, numbers, dots or underscores.');
const phone = z.string().trim().regex(/^\+?[0-9 ]{7,18}$/, 'Enter a valid phone number.');

export const loginSchema = z.strictObject({ email: z.email().toLowerCase(), password: z.string().min(1).max(100) });
export const registerSchema = z.strictObject({ firstName: name, lastName: name, email: z.email().toLowerCase(), password });
export const changePasswordSchema = z.strictObject({ currentPassword: z.string().min(1).max(100), newPassword: password });
export const profileSchema = z.strictObject({ firstName: name, lastName: name, phone, username }).partial();
export const preferencesSchema = z.strictObject({ notifyTransfers: z.boolean(), notifyRequests: z.boolean(), notifyCards: z.boolean() }).partial();
export const budgetSchema = z.strictObject({ monthlyBudgetMinor: amountMinor });

export const transferSchema = z.strictObject({ beneficiaryId: z.string().min(1), amountMinor, note });
export const depositSchema = z.strictObject({ amountMinor, source: z.enum(['bank', 'card', 'ussd']) });
export const paymentRequestSchema = z.strictObject({ beneficiaryId: z.string().min(1), amountMinor, note });

export const beneficiarySchema = z.strictObject({
  name: z.string().trim().min(2).max(60),
  username,
  bankName: z.string().trim().min(2).max(40),
  accountNumber: z.string().regex(/^\d{10}$/, 'Account number must be 10 digits.'),
});
export const beneficiaryUpdateSchema = z.strictObject({
  name: z.string().trim().min(2).max(60), username, bankName: z.string().trim().min(2).max(40), favorite: z.boolean(),
}).partial();

export const cardCreateSchema = z.strictObject({ label: z.string().trim().min(1).max(24), color: z.enum(['black', 'white', 'orange', 'grey']).default('black') });
export const cardUpdateSchema = z.strictObject({
  status: z.enum(['active', 'frozen', 'cancelled']),
  monthlyLimitMinor: amountMinor,
  perTransactionLimitMinor: amountMinor,
}).partial();
export const purchaseSchema = z.strictObject({
  merchant: z.string().trim().min(1).max(40),
  category: z.enum(['food', 'transport', 'shopping', 'subscriptions', 'bills', 'other']),
  amountMinor,
});

const day = z.iso.date();
export const transactionQuerySchema = z.object({
  direction: z.enum(['in', 'out']).optional(),
  category: z.enum(CATEGORIES).optional(),
  cardId: z.string().optional(),
  sort: z.enum(['newest', 'oldest', 'amount']).default('newest'),
  min: z.coerce.number().int().min(0).optional(),
  max: z.coerce.number().int().min(0).optional(),
  q: z.string().trim().max(60).optional(),
  from: day.optional(),
  to: day.optional(),
  offset: z.coerce.number().int().min(0).default(0),
  limit: z.coerce.number().int().min(1).max(100).default(30),
});
export const analyticsQuerySchema = z.object({ month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).optional() });
export const idempotencyKeySchema = z.string({ error: 'An Idempotency-Key header is required.' }).regex(/^[A-Za-z0-9-]{8,80}$/, 'An Idempotency-Key header is required.');
