import { useSyncExternalStore } from "react";
import type { SetStateAction } from "react";

const subscribeToHydration = () => () => {};

export function useBrowserReady() {
  return useSyncExternalStore(subscribeToHydration, () => true, () => false);
}

export function createSessionState<T>(key: string, initialValue: T) {
  let value = initialValue;
  let lastStored: string | null | undefined;
  let storageAvailable = true;
  const listeners = new Set<() => void>();

  function get() {
    if (typeof window === "undefined") return initialValue;
    if (!storageAvailable) return value;

    try {
      const stored = window.sessionStorage.getItem(key);
      if (stored !== lastStored) {
        lastStored = stored;
        value = stored ? JSON.parse(stored) as T : initialValue;
      }
    } catch {
      storageAvailable = false;
    }
    return value;
  }

  function set(update: SetStateAction<T>) {
    const current = get();
    value = typeof update === "function" ? (update as (previous: T) => T)(current) : update;
    if (storageAvailable) {
      try {
        lastStored = JSON.stringify(value);
        window.sessionStorage.setItem(key, lastStored);
      } catch {
        storageAvailable = false;
      }
    }
    listeners.forEach((listener) => listener());
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  }

  function useValue() {
    return useSyncExternalStore(subscribe, get, () => initialValue);
  }

  return { get, set, useValue };
}
