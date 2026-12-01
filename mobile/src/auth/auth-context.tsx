import * as SecureStore from 'expo-secure-store';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { API_URL, authHeaders } from '@/constants/api';

export type Account = {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string | null;
  avatar_url?: string | null;
  handle?: string | null;
  verification_status?: string | null;
  phone_verified_at?: string | null;
  id_document_url?: string | null;
  id_document_type?: string | null;
  id_review_status?: string | null;
  face_match_status?: string | null;
  bank_name?: string | null;
  bank_account_type?: string | null;
  bank_account_last4?: string | null;
  bank_review_status?: string | null;
  notify_messages?: boolean;
  notify_offers?: boolean;
  notify_orders?: boolean;
  show_location?: boolean;
  message_policy?: string | null;
  payout_holder?: string | null;
  payout_bank?: string | null;
  payout_account?: string | null;
  bio?: string | null;
  location?: string | null;
};

type AuthValue = {
  user: Account | null;
  token: string | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
};

const AuthContext = createContext<AuthValue | null>(null);

async function readStored(): Promise<{ token: string | null; user: Account | null }> {
  try {
    const token = await SecureStore.getItemAsync('token');
    const raw = await SecureStore.getItemAsync('user');
    const user = raw ? (JSON.parse(raw) as Account) : null;
    return { token, user };
  } catch {
    return { token: null, user: null };
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Account | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  const logout = useCallback(async () => {
    try {
      await SecureStore.deleteItemAsync('token');
      await SecureStore.deleteItemAsync('user');
    } catch {
      // The phone may already have cleared the store.
    }
    setToken(null);
    setUser(null);
  }, []);

  const refresh = useCallback(async () => {
    const stored = await readStored();
    setToken(stored.token);
    setUser(stored.user);
    if (!stored.token) return;

    try {
      const response = await fetch(`${API_URL}/me`, {
        headers: authHeaders(stored.token),
      });
      if (response.status === 401) {
        await logout();
        return;
      }
      if (!response.ok) return;
      const account = (await response.json()) as Account;
      setUser(account);
      await SecureStore.setItemAsync('user', JSON.stringify(account));
    } catch {
      // Keep the stored account if the server is briefly unreachable.
    }
  }, [logout]);

  const login = useCallback(async (email: string, password: string) => {
    let response: Response;
    try {
      response = await fetch(`${API_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
    } catch {
      throw new Error(`The server can't be reached at ${API_URL}`);
    }

    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.token) {
      throw new Error(typeof data.error === 'string' ? data.error : 'Log in failed');
    }

    const account = data.user as Account;
    await SecureStore.setItemAsync('token', data.token);
    await SecureStore.setItemAsync('user', JSON.stringify(account));
    setToken(data.token);
    setUser(account);
  }, []);

  useEffect(() => {
    refresh().finally(() => setReady(true));
  }, [refresh]);

  const value = useMemo(
    () => ({ user, token, ready, login, logout, refresh }),
    [user, token, ready, login, logout, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return value;
}
