import React, { useEffect, useRef } from 'react';
import { Platform, useColorScheme } from 'react-native';

const TURNSTILE_SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

type TurnstileApi = {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      action?: string;
      theme?: 'light' | 'dark' | 'auto';
      callback?: (token: string) => void;
      'expired-callback'?: () => void;
      'error-callback'?: () => void;
    }
  ) => string;
  remove: (widgetId: string) => void;
};

type TurnstileWindow = Window & { turnstile?: TurnstileApi };

let scriptPromise: Promise<TurnstileApi | null> | null = null;

function loadTurnstileScript(): Promise<TurnstileApi | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(null);
  }
  const win = window as TurnstileWindow;
  if (win.turnstile) return Promise.resolve(win.turnstile);
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${TURNSTILE_SCRIPT_SRC}"]`
    );
    if (existing) {
      if (win.turnstile) {
        resolve(win.turnstile);
        return;
      }
      existing.addEventListener('load', () => resolve(win.turnstile ?? null), { once: true });
      existing.addEventListener('error', () => {
        scriptPromise = null;
        resolve(null);
      }, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = TURNSTILE_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(win.turnstile ?? null);
    script.onerror = () => {
      scriptPromise = null;
      resolve(null);
    };
    document.head.appendChild(script);
  });

  return scriptPromise;
}

type Props = {
  siteKey?: string | null;
  action?: string;
  resetKey?: number;
  onToken: (token: string) => void;
  onExpire: () => void;
};

/**
 * Web-only Cloudflare Turnstile Managed widget.
 * Renders nothing on native platforms or when `siteKey` is empty.
 */
export default function TurnstileWidget({ siteKey, action, resetKey = 0, onToken, onExpire }: Props) {
  const scheme = useColorScheme();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const onTokenRef = useRef(onToken);
  const onExpireRef = useRef(onExpire);

  useEffect(() => {
    onTokenRef.current = onToken;
    onExpireRef.current = onExpire;
  }, [onToken, onExpire]);

  const activeKey = Platform.OS === 'web' && siteKey ? siteKey.trim() : '';

  useEffect(() => {
    if (!activeKey) return;
    let cancelled = false;
    let widgetId: string | null = null;
    let apiRef: TurnstileApi | null = null;

    loadTurnstileScript().then((turnstile) => {
      if (cancelled || !turnstile || !containerRef.current) return;
      apiRef = turnstile;
      try {
        widgetId = turnstile.render(containerRef.current, {
          sitekey: activeKey,
          ...(action ? { action } : {}),
          theme: scheme === 'dark' ? 'dark' : 'light',
          callback: (token) => onTokenRef.current(token),
          'expired-callback': () => onExpireRef.current(),
          'error-callback': () => onExpireRef.current(),
        });
      } catch {
        onExpireRef.current();
      }
    });

    return () => {
      cancelled = true;
      if (widgetId && apiRef) {
        try {
          apiRef.remove(widgetId);
        } catch {
          // ignore
        }
      }
    };
  }, [activeKey, action, resetKey, scheme]);

  if (!activeKey) return null;

  return React.createElement('div', {
    ref: containerRef,
    style: {
      marginTop: 16,
      minHeight: 65,
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
    },
  });
}
