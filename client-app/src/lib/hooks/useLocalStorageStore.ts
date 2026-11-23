"use client";

import { useCallback, useSyncExternalStore } from "react";

type CacheEntry = { raw: string | null; value: unknown };

const valueCache = new Map<string, CacheEntry>();
const keyListeners = new Map<string, Set<() => void>>();

const emptySubscribe = () => () => {};
const getClientTrue = () => true;
const getServerFalse = () => false;

function readRaw(key: string): string | null {
  try {
    return typeof window !== "undefined" ? window.localStorage.getItem(key) : null;
  } catch {
    return null;
  }
}

function notify(key: string) {
  const listeners = keyListeners.get(key);
  if (!listeners) return;
  for (const listener of Array.from(listeners)) listener();
}

function subscribeToKey(key: string, onStoreChange: () => void) {
  let listeners = keyListeners.get(key);
  if (!listeners) {
    listeners = new Set();
    keyListeners.set(key, listeners);
  }
  listeners.add(onStoreChange);

  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === key) onStoreChange();
  };
  window.addEventListener("storage", handleStorage);

  return () => {
    listeners.delete(onStoreChange);
    if (listeners.size === 0) keyListeners.delete(key);
    window.removeEventListener("storage", handleStorage);
  };
}

export interface LocalStorageStoreOptions<T> {
  key: string;
  fallback: T;
  parse: (raw: string) => T | undefined;
  serialize: (value: T) => string;
}

export interface LocalStorageStore<T> {
  value: T;
  setValue: (next: T) => void;
  updateValue: (updater: (previous: T) => T) => void;
  removeValue: () => void;
  hydrated: boolean;
}

export function useLocalStorageStore<T>({
  key,
  fallback,
  parse,
  serialize,
}: LocalStorageStoreOptions<T>): LocalStorageStore<T> {
  const subscribe = useCallback(
    (onStoreChange: () => void) => subscribeToKey(key, onStoreChange),
    [key]
  );

  const getSnapshot = useCallback((): T => {
    const raw = readRaw(key);
    const cached = valueCache.get(key);
    if (cached && cached.raw === raw) return cached.value as T;

    let parsed: T | undefined;
    if (raw !== null) {
      try {
        parsed = parse(raw);
      } catch {
        parsed = undefined;
      }
    }
    const value = parsed === undefined ? fallback : parsed;
    valueCache.set(key, { raw, value });
    return value;
  }, [key, fallback, parse]);

  const getServerSnapshot = useCallback((): T => fallback, [fallback]);

  const value = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const setValue = useCallback(
    (next: T) => {
      try {
        window.localStorage.setItem(key, serialize(next));
      } catch {
        // Fallback for storage restricted environments
      }
      notify(key);
    },
    [key, serialize]
  );

  const updateValue = useCallback(
    (updater: (previous: T) => T) => {
      setValue(updater(getSnapshot()));
    },
    [getSnapshot, setValue]
  );

  const removeValue = useCallback(() => {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // ignore
    }
    notify(key);
  }, [key]);

  const hydrated = useSyncExternalStore(
    emptySubscribe,
    getClientTrue,
    getServerFalse
  );

  return { value, setValue, updateValue, removeValue, hydrated };
}
