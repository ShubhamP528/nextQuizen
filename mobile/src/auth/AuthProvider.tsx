import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as Keychain from 'react-native-keychain';
import { useQueryClient } from '@tanstack/react-query';
import { api, configureAuth } from '../api/client';
import type { Context } from '../api/types';

/**
 * Session handling. The token lives in the platform's secure storage
 * (Android Keystore / iOS Keychain), never in plain AsyncStorage.
 */
const SERVICE = 'com.quizen.app.session';

type SignUpInput = { name: string; email: string; password: string; joinCode?: string };
type AuthValue = {
  status: 'loading' | 'signedOut' | 'signedIn';
  context: Context | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (input: SignUpInput) => Promise<{ joinError: string | null }>;
  signOut: () => Promise<void>;
  /** Re-read the user/org/role (after switching or joining an organization). */
  refreshContext: () => Promise<void>;
  /** Replace the stored token (the server issues a new one after a password change). */
  replaceToken: (token: string) => Promise<void>;
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<AuthValue['status']>('loading');
  const [context, setContext] = useState<Context | null>(null);

  const clear = useCallback(async () => {
    await Keychain.resetGenericPassword({ service: SERVICE }).catch(() => {});
    configureAuth(null);
    queryClient.clear();
    setContext(null);
    setStatus('signedOut');
  }, [queryClient]);

  const loadContext = useCallback(async () => {
    const ctx = await api<Context>('/api/me');
    setContext(ctx);
    setStatus('signedIn');
  }, []);

  const store = useCallback(
    async (token: string) => {
      await Keychain.setGenericPassword('session', token, { service: SERVICE });
      configureAuth(token, () => void clear());
    },
    [clear]
  );

  // Restore the session on launch
  useEffect(() => {
    (async () => {
      try {
        const saved = await Keychain.getGenericPassword({ service: SERVICE });
        if (!saved) return setStatus('signedOut');
        configureAuth(saved.password, () => void clear());
        await loadContext();
      } catch {
        await clear();
      }
    })();
  }, [clear, loadContext]);

  const value = useMemo<AuthValue>(
    () => ({
      status,
      context,
      async signIn(email, password) {
        const res = await api<{ token: string }>('/api/auth/login', { method: 'POST', body: { email, password } });
        await store(res.token);
        await loadContext();
      },
      async signUp({ name, email, password, joinCode }) {
        const res = await api<{ token: string; joinError: string | null }>('/api/auth/register', {
          method: 'POST',
          body: { name, email, password, ...(joinCode ? { joinCode } : {}) },
        });
        await store(res.token);
        await loadContext();
        return { joinError: res.joinError };
      },
      async signOut() {
        await clear();
      },
      async refreshContext() {
        queryClient.clear();
        await loadContext();
      },
      async replaceToken(token) {
        await store(token);
      },
    }),
    [status, context, store, loadContext, clear, queryClient]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const v = useContext(AuthContext);
  if (!v) throw new Error('useAuth must be used inside AuthProvider');
  return v;
}

/** The signed-in context; only call on screens behind the auth gate. */
export function useSession(): Context {
  const { context } = useAuth();
  if (!context) throw new Error('useSession called while signed out');
  return context;
}
