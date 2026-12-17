import { useSyncExternalStore } from 'react';
import { localDate } from '@/data/seed';

function subscribeToDate(listener: () => void) {
  const timer = setInterval(listener, 60_000);
  return () => clearInterval(timer);
}

function getTodaySnapshot() {
  return localDate(new Date());
}

function getServerSnapshot() {
  return null;
}

export function useTodayDate() {
  return useSyncExternalStore(
    subscribeToDate,
    getTodaySnapshot,
    getServerSnapshot,
  );
}
