import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { onlineManager, QueryClient } from '@tanstack/react-query';
import { ApiError } from '@/api/client';
import { useNetwork } from '@/stores/network';

export const CACHE_AGE = 7 * 24 * 60 * 60 * 1000;
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      gcTime: CACHE_AGE,
      retry: (count, error) => error instanceof ApiError && error.uncertain && count < 1,
    },
    // Money must never be queued and replayed later: fail immediately and let the user decide.
    mutations: { retry: false, networkMode: 'always' },
  },
});
export const persister = createAsyncStoragePersister({ storage: AsyncStorage, key: 'finora.cache' });

onlineManager.setEventListener((setOnline) =>
  NetInfo.addEventListener((state) => {
    const connected = state.isConnected !== false;
    useNetwork.setState({ device: connected });
    setOnline(connected);
  }),
);

export async function clearCache() {
  queryClient.clear();
  await persister.removeClient();
}
