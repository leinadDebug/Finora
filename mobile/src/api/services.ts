import { request } from './client';
import type * as T from '@/types';

const query = (params: object) => {
  const entries = Object.entries(params).filter(([, v]) => v !== undefined && v !== '');
  return entries.length ? `?${entries.map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`).join('&')}` : '';
};
type Session = { token: string; user: T.User };
export type Money = { beneficiaryId: string; amountMinor: number; note: string };

export const api = {
  login: (body: { email: string; password: string }) => request<Session>('/auth/login', { method: 'POST', body }),
  register: (body: { firstName: string; lastName: string; email: string; password: string }) => request<Session>('/auth/register', { method: 'POST', body }),
  logout: () => request<void>('/auth/logout', { method: 'POST' }),
  logoutOthers: () => request<{ revoked: number }>('/auth/logout-others', { method: 'POST' }),
  changePassword: (body: { currentPassword: string; newPassword: string }) => request<void>('/auth/password', { method: 'POST', body }),
  me: () => request<T.User>('/accounts/me'),
  updateProfile: (body: Partial<Pick<T.User, 'firstName' | 'lastName' | 'phone' | 'username'>>) => request<T.User>('/accounts/me', { method: 'PATCH', body }),
  updatePreferences: (body: Partial<T.User['preferences']>) => request<T.User>('/accounts/me/preferences', { method: 'PATCH', body }),
  accounts: () => request<T.Account[]>('/accounts'),
  setBudget: (monthlyBudgetMinor: number) => request<T.Account>('/accounts/budget', { method: 'PUT', body: { monthlyBudgetMinor } }),
  resetDemo: () => request<void>('/accounts/reset-demo', { method: 'POST' }),
  transactions: (filters: T.TransactionFilters & { offset?: number; limit?: number }) => request<T.TransactionPage>(`/transactions${query(filters)}`),
  transaction: (id: string) => request<T.TransactionDetail>(`/transactions/${id}`),
  transfer: (body: Money, key: string) => request<T.Transaction>('/transfers', { method: 'POST', body, key }),
  deposit: (body: { amountMinor: number; source: 'bank' | 'card' | 'ussd' }, key: string) => request<T.Transaction>('/deposits', { method: 'POST', body, key }),
  requests: () => request<T.PaymentRequest[]>('/payment-requests'),
  createRequest: (body: Money, key: string) => request<T.PaymentRequest>('/payment-requests', { method: 'POST', body, key }),
  resolveRequest: (id: string, action: 'simulate-payment' | 'cancel') => request(`/payment-requests/${id}/${action}`, { method: 'POST' }),
  beneficiaries: () => request<T.Beneficiary[]>('/beneficiaries'),
  addBeneficiary: (body: { name: string; username: string; bankName: string; accountNumber: string }) => request<T.Beneficiary>('/beneficiaries', { method: 'POST', body }),
  updateBeneficiary: (id: string, body: Partial<Pick<T.Beneficiary, 'name' | 'username' | 'bankName' | 'favorite'>>) => request<T.Beneficiary>(`/beneficiaries/${id}`, { method: 'PATCH', body }),
  removeBeneficiary: (id: string) => request<void>(`/beneficiaries/${id}`, { method: 'DELETE' }),
  cards: () => request<T.Card[]>('/cards'),
  createCard: (label: string, color: T.Card['color'] = 'black') => request<T.Card>('/cards', { method: 'POST', body: { label, color } }),
  hub: () => request<T.HubView>('/hub'),
  operate: <R = unknown>(name: string, body: object, key: string) => request<R>(`/hub/${name}`, { method: 'POST', body, key }),
  updateCard: (id: string, body: { status?: 'active' | 'frozen' | 'cancelled'; monthlyLimitMinor?: number; perTransactionLimitMinor?: number }) => request<T.Card>(`/cards/${id}`, { method: 'PATCH', body }),
  purchase: (id: string, body: { merchant: string; category: T.Category; amountMinor: number }, key: string) => request<T.Transaction>(`/cards/${id}/purchases`, { method: 'POST', body, key }),
  analytics: () => request<T.Analytics>('/analytics/spending'),
  notifications: () => request<T.AppNotification[]>('/notifications'),
  readNotification: (id: string) => request<void>(`/notifications/${id}/read`, { method: 'POST' }),
  readAllNotifications: () => request<void>('/notifications/read-all', { method: 'POST' }),
};
