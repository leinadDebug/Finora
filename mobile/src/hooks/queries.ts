import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/api/services';
import type { TransactionFilters } from '@/types';
import { haptic } from '@/utils/haptics';

export const useAccount = () => useQuery({ queryKey: ['accounts'], queryFn: api.accounts, select: (a) => a[0] });
export const useAnalytics = () => useQuery({ queryKey: ['analytics'], queryFn: api.analytics });
export const useBeneficiaries = () => useQuery({ queryKey: ['beneficiaries'], queryFn: api.beneficiaries });
export const useCards = () => useQuery({ queryKey: ['cards'], queryFn: api.cards });
export const useRequests = () => useQuery({ queryKey: ['requests'], queryFn: api.requests });
export const useNotifications = () => useQuery({ queryKey: ['notifications'], queryFn: api.notifications });
export const useTransaction = (id: string) => useQuery({ queryKey: ['transaction', id], queryFn: () => api.transaction(id) });
export const useRecent = (limit = 3, cardId?: string) =>
  useQuery({ queryKey: ['transactions', 'recent', limit, cardId], queryFn: () => api.transactions({ limit, cardId }) });
export const useHistory = (filters: TransactionFilters) =>
  useInfiniteQuery({
    queryKey: ['transactions', 'history', filters],
    queryFn: ({ pageParam }) => api.transactions({ ...filters, offset: pageParam, limit: 30 }),
    initialPageParam: 0,
    getNextPageParam: (last) => last.nextOffset ?? undefined,
  });

/**
 * Every write goes through here: haptics, then refetch from the server (the source of truth).
 * No optimistic balance updates.
 */
export function useAction<TInput, TResult>(fn: (input: TInput) => Promise<TResult>, onSuccess?: (result: TResult) => void) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (result) => {
      haptic.success();
      onSuccess?.(result);
    },
    onError: () => haptic.error(),
    onSettled: () => client.invalidateQueries(),
  });
}
