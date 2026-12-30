import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { newKey } from '@/utils/id';

/**
 * Remembers the Idempotency-Key of any payment whose outcome is unknown (timeout, app killed).
 * Submitting the same payment again reuses the key, so the server cannot apply it twice.
 */
interface Pending {
  keys: Record<string, { key: string; at: number }>;
  keyFor: (fingerprint: string) => string;
  settle: (fingerprint: string) => void;
}
export const usePending = create<Pending>()(
  persist(
    (set, get) => ({
      keys: {},
      keyFor(fingerprint) {
        const found = get().keys[fingerprint];
        if (found && Date.now() - found.at < 24 * 60 * 60 * 1000) return found.key;
        const key = newKey();
        set({ keys: { ...get().keys, [fingerprint]: { key, at: Date.now() } } });
        return key;
      },
      settle(fingerprint) {
        const { [fingerprint]: _done, ...keys } = get().keys;
        set({ keys });
      },
    }),
    { name: 'finora.pending', storage: createJSONStorage(() => AsyncStorage) },
  ),
);
