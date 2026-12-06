"use client";

import { useMemo, useSyncExternalStore } from "react";
import { minutesOfDay, toDateKey } from "@/lib/time";

// A shared clock ticking every 30s. On the server (and during hydration) it reports 0,
// so time-dependent UI only renders in the browser.
let now = 0;
let timer: ReturnType<typeof setInterval> | undefined;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!timer) {
    timer = setInterval(() => {
      now = Date.now();
      listeners.forEach((l) => l());
    }, 30_000);
  }
  return () => {
    listeners.delete(listener);
    if (!listeners.size) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}

function getSnapshot() {
  if (!now) now = Date.now();
  return now;
}

const getServerSnapshot = () => 0;

/** Current timestamp in ms, or 0 before hydration. */
export function useNow() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

const noopSubscribe = () => () => {};

/** false on the server and during hydration, true afterwards. */
export function useHydrated() {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}

/** Today's date key and minutes since midnight, from the shared clock. Browser only. */
export function useClock() {
  const now = useNow();
  return useMemo(() => {
    const d = new Date(now);
    return { now, today: toDateKey(d), nowMinutes: minutesOfDay(d) };
  }, [now]);
}
