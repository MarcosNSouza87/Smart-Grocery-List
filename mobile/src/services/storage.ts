import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

// Declared here because the app's tsconfig doesn't include the DOM lib
declare const localStorage: {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
};

const KEY = 'auth_token';
const isWeb = Platform.OS === 'web';

// SecureStore is not available on web, so the web preview falls back to localStorage.
export const tokenStorage = {
  get: async () => (isWeb ? localStorage.getItem(KEY) : SecureStore.getItemAsync(KEY)),
  set: async (token: string) => (isWeb ? localStorage.setItem(KEY, token) : SecureStore.setItemAsync(KEY, token)),
  remove: async () => (isWeb ? localStorage.removeItem(KEY) : SecureStore.deleteItemAsync(KEY)),
};
