import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { create } from 'zustand';
import type { User } from '@/types';

const TOKEN = 'finora.token';
const USER = 'finora.user';
// SecureStore (iOS Keychain) on device. The web branch exists only for browser previews.
const secure = {
  get: () => (Platform.OS === 'web' ? AsyncStorage.getItem(TOKEN) : SecureStore.getItemAsync(TOKEN)),
  set: (v: string) => (Platform.OS === 'web' ? AsyncStorage.setItem(TOKEN, v) : SecureStore.setItemAsync(TOKEN, v)),
  clear: () => (Platform.OS === 'web' ? AsyncStorage.removeItem(TOKEN) : SecureStore.deleteItemAsync(TOKEN)),
};

interface Session {
  ready: boolean;
  token: string | null;
  user: User | null;
  restore: () => Promise<void>;
  signIn: (token: string, user: User) => Promise<void>;
  setUser: (user: User) => void;
  signOut: () => Promise<void>;
}

export const useSession = create<Session>((set) => ({
  ready: false,
  token: null,
  user: null,
  async restore() {
    try {
      const [token, user] = await Promise.all([secure.get(), AsyncStorage.getItem(USER)]);
      if (token && user) set({ token, user: JSON.parse(user) as User });
    } finally {
      set({ ready: true });
    }
  },
  async signIn(token, user) {
    await Promise.all([secure.set(token), AsyncStorage.setItem(USER, JSON.stringify(user))]);
    set({ token, user });
  },
  setUser(user) {
    set({ user });
    AsyncStorage.setItem(USER, JSON.stringify(user)).catch(() => {});
  },
  async signOut() {
    set({ token: null, user: null });
    await Promise.all([secure.clear(), AsyncStorage.removeItem(USER)]);
  },
}));
