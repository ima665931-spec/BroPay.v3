import { useEffect, useRef } from 'react';

type BackHandlerEntry = {
  id: number;
  handler: () => boolean;
};

let nextHandlerId = 1;
const registeredHandlers: BackHandlerEntry[] = [];

/**
 * Registers a LIFO back-button interceptor. Handlers registered most recently
 * execute first; returning `true` consumes the back event and stops bubbling.
 */
export function registerAndroidBackHandler(handler: () => boolean): () => void {
  const id = nextHandlerId++;
  registeredHandlers.push({ id, handler });
  return () => {
    const idx = registeredHandlers.findIndex((entry) => entry.id === id);
    if (idx !== -1) {
      registeredHandlers.splice(idx, 1);
    }
  };
}

/**
 * Invokes registered handlers in reverse registration (topmost-first) order.
 * Returns `true` if any handler consumed the back press.
 */
export function runRegisteredBackHandlers(): boolean {
  const snapshot = [...registeredHandlers];
  for (let i = snapshot.length - 1; i >= 0; i -= 1) {
    const stillActive = registeredHandlers.some((entry) => entry.id === snapshot[i].id);
    if (!stillActive) continue;
    if (snapshot[i].handler()) {
      return true;
    }
  }
  return false;
}

export function clearAllAndroidBackHandlers(): void {
  registeredHandlers.length = 0;
}

/**
 * React hook that intercepts Android hardware/system Back while `enabled` is true.
 */
export function useAndroidBackHandler(enabled: boolean, onBack: () => void): void {
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;

  useEffect(() => {
    if (!enabled) return;
    return registerAndroidBackHandler(() => {
      onBackRef.current();
      return true;
    });
  }, [enabled]);
}
