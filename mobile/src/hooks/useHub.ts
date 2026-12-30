import { useQuery } from '@tanstack/react-query';
import { ApiError } from '@/api/client';
import { api } from '@/api/services';
import { usePending } from '@/stores/pending';
import { useAction } from './queries';

export const useHub = () => useQuery({ queryKey: ['hub'], queryFn: api.hub });

/**
 * Runs a feature operation. The idempotency key is kept until the outcome is known,
 * so retrying a timed-out payment cannot apply it twice.
 */
export function useOp<R = unknown>(name: string, onDone?: (result: R) => void) {
  return useAction(async (input: object) => {
    const print = JSON.stringify([name, input]);
    try {
      const result = await api.operate<R>(name, input, usePending.getState().keyFor(print));
      usePending.getState().settle(print);
      return result;
    } catch (error) {
      if (!(error as ApiError).uncertain) usePending.getState().settle(print);
      throw error;
    }
  }, onDone);
}
