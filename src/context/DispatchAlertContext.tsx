import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useAuth } from './AuthContext';
import { api } from '../services/api';
import {
  enablePushNotifications,
  getPushStatus,
  syncExistingPushSubscription,
  type PushStatus,
} from '../services/push';
import { playNewRideChime, unlockAlertAudio } from '../services/alertSound';

type DispatchAlertState = {
  waitingCount: number;
  activeCount: number;
  latestWaitingAt: string | null;
  pushStatus: PushStatus;
  refreshSummary: () => Promise<void>;
  refreshPushStatus: () => Promise<void>;
  enablePush: () => Promise<PushStatus>;
};

const DispatchAlertContext = createContext<DispatchAlertState | null>(null);

const SUMMARY_POLL_MS = 5000;

/** Resets cleanly whenever the signed-in user or role changes. */
export function DispatchAlertProvider({ children }: { children: ReactNode }) {
  const { user, isAuthenticated } = useAuth();
  const scopeKey = isAuthenticated && user?.id ? `${user.id}:${user.role ?? 'customer'}` : 'signed-out';
  return (
    <DispatchAlertStateProvider
      key={scopeKey}
      userId={isAuthenticated ? user?.id : undefined}
      isOwner={isAuthenticated && user?.role === 'owner'}
    >
      {children}
    </DispatchAlertStateProvider>
  );
}

function DispatchAlertStateProvider({
  userId,
  isOwner,
  children,
}: {
  userId?: string;
  isOwner: boolean;
  children: ReactNode;
}) {
  const [waitingCount, setWaitingCount] = useState(0);
  const [activeCount, setActiveCount] = useState(0);
  const [latestWaitingAt, setLatestWaitingAt] = useState<string | null>(null);
  const [pushStatus, setPushStatus] = useState<PushStatus>('unsupported');

  const initializedRef = useRef(false);
  const prevWaitingRef = useRef(0);
  const prevLatestRef = useRef<string | null>(null);

  const refreshPushStatus = useCallback(async () => {
    setPushStatus(await getPushStatus());
  }, []);

  const enablePush = useCallback(async () => {
    const next = await enablePushNotifications();
    setPushStatus(next);
    return next;
  }, []);

  // Sync existing granted push subscriptions on sign-in for both owners and customers
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    syncExistingPushSubscription()
      .then((status) => {
        if (!cancelled) setPushStatus(status);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const refreshSummary = useCallback(async () => {
    if (!isOwner) return;
    try {
      const data = await api.owner.summary();
      const arrived =
        initializedRef.current &&
        (data.waitingCount > prevWaitingRef.current ||
          (data.latestWaitingAt !== null && data.latestWaitingAt !== prevLatestRef.current && data.waitingCount > 0));

      initializedRef.current = true;
      prevWaitingRef.current = data.waitingCount;
      prevLatestRef.current = data.latestWaitingAt;

      setWaitingCount(data.waitingCount);
      setActiveCount(data.activeCount);
      setLatestWaitingAt(data.latestWaitingAt);

      if (arrived) {
        playNewRideChime();
        if (Platform.OS !== 'web') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
        }
      }
    } catch {
      // Keep last known counts on transient network failure
    }
  }, [isOwner]);

  useEffect(() => {
    if (!isOwner) return;

    unlockAlertAudio();
    const initial = setTimeout(() => {
      refreshSummary();
    }, 0);
    const timer = setInterval(refreshSummary, SUMMARY_POLL_MS);

    const appSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshSummary();
    });

    const onWebWake = () => {
      if (typeof document === 'undefined' || !document.hidden) refreshSummary();
    };
    const onSwMessage = (event: MessageEvent) => {
      if (event.data?.type === 'BRUGRIDE_PUSH_RECEIVED' || event.data?.type === 'BRUGRIDE_PUSH_OPEN') {
        refreshSummary();
      }
    };

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      document.addEventListener('visibilitychange', onWebWake);
      window.addEventListener('focus', onWebWake);
      window.addEventListener('online', onWebWake);
      navigator.serviceWorker?.addEventListener('message', onSwMessage);
    }

    return () => {
      clearTimeout(initial);
      clearInterval(timer);
      appSub.remove();
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        document.removeEventListener('visibilitychange', onWebWake);
        window.removeEventListener('focus', onWebWake);
        window.removeEventListener('online', onWebWake);
        navigator.serviceWorker?.removeEventListener('message', onSwMessage);
      }
    };
  }, [isOwner, refreshSummary]);

  return (
    <DispatchAlertContext.Provider
      value={{
        waitingCount,
        activeCount,
        latestWaitingAt,
        pushStatus,
        refreshSummary,
        refreshPushStatus,
        enablePush,
      }}
    >
      {children}
    </DispatchAlertContext.Provider>
  );
}

export function useDispatchAlert() {
  const ctx = useContext(DispatchAlertContext);
  if (!ctx) throw new Error('useDispatchAlert must be used within DispatchAlertProvider');
  return ctx;
}
