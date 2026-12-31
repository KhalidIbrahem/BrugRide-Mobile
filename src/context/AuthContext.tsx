import { createContext, useContext, useEffect, useRef, useState, useCallback, ReactNode } from 'react';
import * as storage from '../services/storage';
import { ApiError, api, setUnauthorizedHandler } from '../services/api';
import { getCurrentPushEndpoint, unsubscribeFromPush } from '../services/push';
import type { User } from '../types';

type AuthState = {
  isLoading: boolean;
  isAuthenticated: boolean;
  user: User | null;
  requestCode: (email: string, turnstileToken?: string) => Promise<{ sessionId: string; delivery: 'email' | 'console' }>;
  verifyCode: (sessionId: string, code: string, email: string) => Promise<void>;
  updateProfile: (data: Partial<Pick<User, 'firstName' | 'lastName' | 'phone'>>) => Promise<void>;
  /** Fetch the latest profile, for example the ride count after a trip. */
  refreshUser: () => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const signingOutRef = useRef(false);

  const signOut = useCallback(async () => {
    if (signingOutRef.current) return;
    signingOutRef.current = true;
    try {
      const pushEndpoint = await getCurrentPushEndpoint().catch(() => null);
      await unsubscribeFromPush().catch(() => {});
      await api.auth.logout(pushEndpoint ?? undefined).catch(() => {});
      await storage.deleteToken();
      await storage.deleteUser();
      setUser(null);
    } finally {
      signingOutRef.current = false;
    }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      signOut();
    });

    (async () => {
      let savedUser: User | null = null;
      try {
        const token = await storage.getToken();
        savedUser = token ? await storage.getUser() : null;
        if (!token || !savedUser) return;

        if (savedUser.role === 'owner' || savedUser.role === 'driver') {
          // Keep isLoading = true until api.auth.me() confirms the role so tampered
          // localStorage never mounts Owner/Driver UI AND verified owners/drivers land on their home tab.
          const fresh = await api.auth.me();
          await storage.saveUser(fresh);
          setUser(fresh);
          return;
        }

        // Customer profile: render customer shell immediately with role forced to 'customer',
        // then confirm with the server in the background.
        setUser({ ...savedUser, role: 'customer' });
        setIsLoading(false);
        const fresh = await api.auth.me();
        await storage.saveUser(fresh);
        setUser(fresh);
      } catch (err) {
        // Offline fallback for cached privileged profile: still never mount Owner/Driver UI unverified.
        if ((savedUser?.role === 'owner' || savedUser?.role === 'driver') && !(err instanceof ApiError && err.status === 401)) {
          setUser({ ...savedUser, role: 'customer', driverId: undefined });
        }
      } finally {
        setIsLoading(false);
      }
    })();

    return () => setUnauthorizedHandler(null);
  }, [signOut]);

  const requestCode = useCallback(
    (email: string, turnstileToken?: string) => api.auth.requestCode(email, turnstileToken),
    []
  );

  const verifyCode = useCallback(async (sessionId: string, code: string, email: string) => {
    const { token, user: authUser } = await api.auth.verifyCode(sessionId, code, email);
    await storage.saveToken(token);
    await storage.saveUser(authUser);
    setUser(authUser);
  }, []);

  const updateProfile = useCallback(async (data: Partial<Pick<User, 'firstName' | 'lastName' | 'phone'>>) => {
    const updated = await api.auth.updateProfile(data);
    await storage.saveUser(updated);
    setUser(updated);
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const fresh = await api.auth.me();
      await storage.saveUser(fresh);
      setUser(fresh);
    } catch {}
  }, []);

  const deleteAccount = useCallback(async () => {
    await api.auth.deleteAccount();
    await signOut();
  }, [signOut]);

  return (
    <AuthContext.Provider
      value={{
        isLoading,
        isAuthenticated: !!user,
        user,
        requestCode,
        verifyCode,
        updateProfile,
        refreshUser,
        signOut,
        deleteAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
