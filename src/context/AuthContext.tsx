import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react';
import * as storage from '../services/storage';
import { mock } from '../services/mock';
import type { User } from '../types';

type AuthState = {
  isLoading: boolean;
  isAuthenticated: boolean;
  user: User | null;
  signIn: (phone: string) => Promise<string>;
  verifyOTP: (sessionId: string, code: string) => Promise<void>;
  updateProfile: (data: Partial<User>) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const token = await storage.getToken();
        if (token) {
          const savedUser = await storage.getUser();
          if (savedUser) setUser(savedUser);
        }
      } catch {} finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const signIn = useCallback(async (phone: string) => {
    const { sessionId } = await mock.auth.requestOTP(phone);
    return sessionId;
  }, []);

  const verifyOTP = useCallback(async (sessionId: string, code: string) => {
    const { token, user: authUser } = await mock.auth.verifyOTP(sessionId, code);
    await storage.saveToken(token);
    await storage.saveUser(authUser);
    setUser(authUser);
  }, []);

  const updateProfile = useCallback(async (data: Partial<User>) => {
    const updated = await mock.auth.updateProfile(data);
    await storage.saveUser(updated);
    setUser(updated);
  }, []);

  const signOut = useCallback(async () => {
    await storage.deleteToken();
    await storage.deleteUser();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        isLoading,
        isAuthenticated: !!user,
        user,
        signIn,
        verifyOTP,
        updateProfile,
        signOut,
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
