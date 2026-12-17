import type { DataStore } from '@/services/store';
import { dataStore } from '@/services/store';

export type SleepRecord = {
  date: string;
  minutes: number;
  source: 'watch' | 'manual';
};

export interface HealthProvider {
  getSleep(date: string): Promise<SleepRecord | null>;
}

export class MockHealthProvider implements HealthProvider {
  constructor(private readonly store: DataStore) {}

  async getSleep(date: string): Promise<SleepRecord | null> {
    const match = this.store
      .getSnapshot()
      .checkIns.find(
        (checkIn) =>
          checkIn.date === date && checkIn.sleepMinutes !== undefined,
      );
    if (!match || match.sleepMinutes === undefined) {
      return null;
    }
    return {
      date,
      minutes: match.sleepMinutes,
      source: match.sleepSource ?? 'manual',
    };
  }
}

export const healthProvider: HealthProvider = new MockHealthProvider(dataStore);
