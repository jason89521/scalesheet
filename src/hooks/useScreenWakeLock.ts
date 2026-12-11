import { useEffect } from 'react';

/**
 * Keeps the device screen awake via the Screen Wake Lock API while `enabled` is true.
 * Automatically re-acquires the lock when returning to a visible tab, releases on cleanup,
 * and degrades silently when unsupported or rejected by the system (e.g. Low Power Mode).
 */
export function useScreenWakeLock(enabled: boolean) {
  useEffect(() => {
    if (!enabled || typeof navigator === 'undefined' || !('wakeLock' in navigator)) {
      return;
    }

    let cancelled = false;
    let requesting = false;
    let sentinel: WakeLockSentinel | null = null;

    const releaseWakeLock = () => {
      if (!sentinel) return;
      const current = sentinel;
      sentinel = null;
      void current.release().catch(() => {});
    };

    const requestWakeLock = async () => {
      if (cancelled || requesting || sentinel || document.visibilityState !== 'visible') {
        return;
      }

      requesting = true;
      try {
        const nextSentinel = await navigator.wakeLock.request('screen');
        if (cancelled) {
          void nextSentinel.release().catch(() => {});
          return;
        }
        sentinel = nextSentinel;
        nextSentinel.addEventListener(
          'release',
          () => {
            if (sentinel === nextSentinel) {
              sentinel = null;
            }
          },
          { once: true }
        );
      } catch {
        // Silently degrade if unsupported, insecure context, or rejected (e.g. Low Power Mode).
      } finally {
        requesting = false;
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void requestWakeLock();
      }
    };

    void requestWakeLock();
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      releaseWakeLock();
    };
  }, [enabled]);
}
