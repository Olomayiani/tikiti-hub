import { useEffect, useRef } from 'react';

export const SESSION_TIMEOUT_MS = 20 * 60 * 1000;
const LAST_ACTIVITY_KEY = 'tikiti_last_activity';
const ACTIVITY_EVENTS = ['mousedown', 'keydown', 'touchstart', 'scroll', 'pointerdown'];

export function startSessionActivity() {
  localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));
}

export function clearStoredSession() {
  localStorage.removeItem('tikiti_token');
  localStorage.removeItem('tikiti_user');
  localStorage.removeItem(LAST_ACTIVITY_KEY);
  window.dispatchEvent(new Event('tikiti-auth-change'));
}

export function useSessionTimeout(enabled, onTimeout) {
  const lastWrittenAtRef = useRef(0);

  useEffect(() => {
    if (!enabled) return undefined;

    const lastActivity = Number(localStorage.getItem(LAST_ACTIVITY_KEY));
    if (!lastActivity || Date.now() - lastActivity >= SESSION_TIMEOUT_MS) {
      onTimeout();
      return undefined;
    }

    lastWrittenAtRef.current = lastActivity;
    const checkSession = () => {
      const lastSeen = Number(localStorage.getItem(LAST_ACTIVITY_KEY));
      if (!lastSeen || Date.now() - lastSeen >= SESSION_TIMEOUT_MS) onTimeout();
    };
    const recordActivity = () => {
      const now = Date.now();
      if (now - lastWrittenAtRef.current >= 1000) {
        localStorage.setItem(LAST_ACTIVITY_KEY, String(now));
        lastWrittenAtRef.current = now;
      }
    };

    const interval = window.setInterval(checkSession, 30_000);
    ACTIVITY_EVENTS.forEach((eventName) => window.addEventListener(eventName, recordActivity, { passive: true }));
    window.addEventListener('storage', checkSession);

    return () => {
      window.clearInterval(interval);
      ACTIVITY_EVENTS.forEach((eventName) => window.removeEventListener(eventName, recordActivity));
      window.removeEventListener('storage', checkSession);
    };
  }, [enabled, onTimeout]);
}
