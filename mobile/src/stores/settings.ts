import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type Appearance = 'system' | 'light' | 'dark';
interface Settings {
  appearance: Appearance;
  hideBalances: boolean;
  biometricLock: boolean;
  reduceMotion: boolean;
  passcodeOn: boolean;
  introDone: boolean;
  investAccepted: boolean;
  recentSearches: string[];
  set: (patch: Partial<Omit<Settings, 'set'>>) => void;
}
export const useSettings = create<Settings>()(
  persist((set) => ({ appearance: 'light', hideBalances: false, biometricLock: false, reduceMotion: false, passcodeOn: false, introDone: false, investAccepted: false, recentSearches: [], set: (patch) => set(patch) }), {
    name: 'finora.settings',
    storage: createJSONStorage(() => AsyncStorage),
  }),
);
