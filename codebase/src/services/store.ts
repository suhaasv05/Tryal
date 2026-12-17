import AsyncStorage from '@react-native-async-storage/async-storage';
import { createSeedState } from '@/data/seed';
import type { AppState, CheckIn, StudySession } from '@/types/models';

export interface KeyValueStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

export interface DataStore {
  getSnapshot(): AppState;
  subscribe(listener: () => void): () => void;
  hydrate(): Promise<void>;
  saveCheckIn(checkIn: CheckIn): Promise<void>;
  saveStudySession(session: StudySession): Promise<void>;
  replaceState(state: AppState): Promise<void>;
  reset(): Promise<void>;
}

const STORAGE_KEY = 'field-notes-demo-v1';

function isAppState(value: unknown): value is AppState {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const candidate = value as Partial<AppState>;
  return (
    Array.isArray(candidate.templates) &&
    Array.isArray(candidate.experiments) &&
    Array.isArray(candidate.checkIns) &&
    Array.isArray(candidate.studySessions) &&
    Array.isArray(candidate.results) &&
    typeof candidate.decisions === 'object' &&
    candidate.decisions !== null
  );
}

export class AsyncStorageDataStore implements DataStore {
  private state: AppState;
  private readonly listeners = new Set<() => void>();
  private hydrated = false;

  constructor(
    private readonly storage: KeyValueStorage = AsyncStorage,
    seedFactory: () => AppState = createSeedState,
  ) {
    this.seedFactory = seedFactory;
    this.state = seedFactory();
  }

  private readonly seedFactory: () => AppState;

  getSnapshot = () => this.state;

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  async hydrate() {
    if (this.hydrated) {
      return;
    }

    const stored = await this.storage.getItem(STORAGE_KEY);
    if (stored === null) {
      await this.persist(this.state);
    } else {
      let parsed: unknown;
      try {
        parsed = JSON.parse(stored);
      } catch {
        throw new Error('Saved demo data is invalid JSON. Reset the demo data to continue.');
      }
      if (!isAppState(parsed)) {
        throw new Error('Saved demo data has an invalid shape. Reset the demo data to continue.');
      }
      this.state = parsed;
      this.notify();
    }
    this.hydrated = true;
  }

  async saveCheckIn(checkIn: CheckIn) {
    const checkIns = this.state.checkIns.filter(
      (saved) =>
        saved.experimentId !== checkIn.experimentId ||
        saved.assignmentIndex !== checkIn.assignmentIndex,
    );
    await this.commit({ ...this.state, checkIns: [...checkIns, checkIn] });
  }

  async saveStudySession(session: StudySession) {
    const studySessions = this.state.studySessions.filter(
      (saved) =>
        saved.experimentId !== session.experimentId ||
        saved.assignmentIndex !== session.assignmentIndex ||
        saved.startedAt !== session.startedAt,
    );
    await this.commit({ ...this.state, studySessions: [...studySessions, session] });
  }

  async replaceState(state: AppState) {
    await this.commit(state);
  }

  async reset() {
    await this.commit(this.seedFactory());
  }

  private async commit(next: AppState) {
    await this.persist(next);
    this.state = next;
    this.notify();
  }

  private async persist(state: AppState) {
    await this.storage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  private notify() {
    for (const listener of this.listeners) {
      listener();
    }
  }
}

export const dataStore: DataStore = new AsyncStorageDataStore();
