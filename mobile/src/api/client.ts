import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { useNetwork } from '@/stores/network';
import { useSession } from '@/stores/session';

const devHost = Constants.expoConfig?.hostUri?.split(':')[0] ?? 'localhost';
// Inside the Android emulator "localhost" is the emulator itself; 10.0.2.2 is your computer.
const host = Platform.OS === 'android' && (devHost === 'localhost' || devHost === '127.0.0.1') ? '10.0.2.2' : devHost;
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? `http://${host}:4000/api/v1`;

export class ApiError extends Error {
  constructor(message: string, public status: number, public code: string) {
    super(message);
  }
  /** True when we cannot know whether the server applied the request. */
  get uncertain() {
    return this.status === 0 || this.status >= 500;
  }
}

export async function request<T>(path: string, options: { method?: string; body?: unknown; key?: string } = {}): Promise<T> {
  const token = useSession.getState().token;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);
  let response: Response;
  try {
    response = await fetch(API_URL + path, {
      method: options.method ?? 'GET',
      signal: controller.signal,
      headers: {
        ...(options.body !== undefined && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(options.key && { 'Idempotency-Key': options.key }),
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    useNetwork.setState({ server: false });
    throw new ApiError(`Can’t reach Finora at ${API_URL}. Check your connection and that the API is running.`, 0, 'NETWORK');
  } finally {
    clearTimeout(timer);
  }
  useNetwork.setState({ server: true });
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    // Only a rejected session signs the user out; network failures keep the cached session.
    if (response.status === 401 && token && useSession.getState().token === token) void useSession.getState().signOut();
    throw new ApiError(data?.error?.message ?? 'Something went wrong.', response.status, data?.error?.code ?? 'UNKNOWN');
  }
  return data as T;
}
