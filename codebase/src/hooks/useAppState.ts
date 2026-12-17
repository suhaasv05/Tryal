import { useSyncExternalStore } from 'react';
import { dataStore } from '@/services/store';

export function useAppState() {
  return useSyncExternalStore(
    dataStore.subscribe,
    dataStore.getSnapshot,
    dataStore.getSnapshot,
  );
}
