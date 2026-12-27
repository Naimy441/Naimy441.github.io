"use client";

import { useSyncExternalStore } from "react";

/** A value kept in localStorage and shared by every component that reads it. */
export function createStored<T>(key: string, initial: T, valid: (v: unknown) => v is T) {
  let value: T = initial;
  let loaded = false;
  const listeners = new Set<() => void>();

  const read = (): T => {
    try {
      const raw = localStorage.getItem(key);
      const parsed: unknown = raw === null ? initial : JSON.parse(raw);
      return valid(parsed) ? parsed : initial;
    } catch {
      return initial;
    }
  };
  const get = (): T => {
    if (!loaded) {
      value = read();
      loaded = true;
    }
    return value;
  };
  const emit = () => listeners.forEach((l) => l());

  const set = (next: T) => {
    value = next;
    loaded = true;
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // Private mode: the choice lasts for this visit
    }
    emit();
  };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    const onStorage = (e: StorageEvent) => {
      if (e.key !== key) return;
      value = read();
      listener();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  };

  return {
    get,
    set,
    use: () => useSyncExternalStore(subscribe, get, () => initial),
  };
}
