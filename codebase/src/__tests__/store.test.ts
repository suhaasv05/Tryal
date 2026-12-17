import { describe, expect, it } from '@jest/globals';
import { createSeedState } from '@/data/seed';
import {
  AsyncStorageDataStore,
  type KeyValueStorage,
} from '@/services/store';
import type { CheckIn } from '@/types/models';

class MemoryStorage implements KeyValueStorage {
  private readonly values = new Map<string, string>();

  async getItem(key: string) {
    return this.values.get(key) ?? null;
  }

  async setItem(key: string, value: string) {
    this.values.set(key, value);
  }

  async removeItem(key: string) {
    this.values.delete(key);
  }
}

describe('demo seed and DataStore', () => {
  it('keeps the active experiment relative to the supplied date', () => {
    const now = new Date(2026, 11, 14, 12);
    const state = createSeedState(now);
    const active = state.experiments.find(
      (experiment) => experiment.status === 'active',
    );

    expect(active).toBeDefined();
    expect(active?.assignments[5]?.date).toBe('2026-12-14');
    expect(state.checkIns[4]?.sleepMinutes).toBe(432);
  });

  it('persists the seed and restores it in a fresh store', async () => {
    const storage = new MemoryStorage();
    const store = new AsyncStorageDataStore(storage);
    await store.hydrate();
    await store.saveCheckIn({
      experimentId: 'experiment-caffeine-active',
      assignmentIndex: 5,
      date: store.getSnapshot().experiments[0]?.assignments[5]?.date ?? '',
      compliance: 'yes',
      ratings: { rested: 4, energy: 3 },
    });

    const restored = new AsyncStorageDataStore(storage);
    await restored.hydrate();

    expect(restored.getSnapshot().checkIns).toHaveLength(
      store.getSnapshot().checkIns.length,
    );
    expect(
      restored
        .getSnapshot()
        .checkIns.filter(
          (checkIn) =>
            checkIn.experimentId === 'experiment-caffeine-active' &&
            checkIn.assignmentIndex === 5,
        ),
    ).toHaveLength(1);
  });

  it('replaces a saved check-in for the same assignment', async () => {
    const store = new AsyncStorageDataStore(new MemoryStorage());
    await store.hydrate();
    const checkIn: CheckIn = {
      experimentId: 'experiment-caffeine-active',
      assignmentIndex: 5,
      date: '2026-12-14',
      compliance: 'yes',
      ratings: { rested: 3 },
    };

    await store.saveCheckIn(checkIn);
    await store.saveCheckIn({ ...checkIn, compliance: 'partly' });

    const saved = store
      .getSnapshot()
      .checkIns.filter(
        (item) =>
          item.experimentId === checkIn.experimentId &&
          item.assignmentIndex === checkIn.assignmentIndex,
      );
    expect(saved).toHaveLength(1);
    expect(saved[0]?.compliance).toBe('partly');
  });

  it('reports corrupt persisted data instead of silently reseeding', async () => {
    const storage = new MemoryStorage();
    await storage.setItem('field-notes-demo-v1', '{');
    const store = new AsyncStorageDataStore(storage);

    await expect(store.hydrate()).rejects.toThrow('invalid JSON');
  });
});
