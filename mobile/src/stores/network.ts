import { create } from 'zustand';

/** `device` reflects the radio; `server` reflects whether the last API call got through. */
export const useNetwork = create<{ device: boolean; server: boolean }>(() => ({ device: true, server: true }));
export const useOffline = () => useNetwork((s) => !s.device || !s.server);
