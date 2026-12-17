import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react-native';
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { router } from 'expo-router';
import StudyEndScreen from '@/app/study/end';
import { createSeedState } from '@/data/seed';
import { dataStore } from '@/services/store';

const sessionStart = '2026-12-15T17:00:00.000Z';

jest.mock('expo-router', () => ({
  router: {
    back: jest.fn(),
    navigate: jest.fn(),
    push: jest.fn(),
  },
  useLocalSearchParams: () => ({
    experimentId: 'experiment-library-finished',
    assignmentIndex: '3',
    startedAt: sessionStart,
  }),
}));

describe('StudyEndScreen', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    const state = createSeedState(new Date());
    await dataStore.replaceState({
      ...state,
      studySessions: [
        {
          experimentId: 'experiment-library-finished',
          assignmentIndex: 3,
          startedAt: sessionStart,
          endedAt: '2026-12-15T18:05:00.000Z',
          pausedMs: 300_000,
          pauses: 2,
          location: 'library',
        },
      ],
    });
  });

  afterEach(async () => {
    await cleanup();
  });

  it('shows elapsed time and saves focus and actual location', async () => {
    const screen = await render(<StudyEndScreen />);
    expect(screen.getByText('60 min')).toBeTruthy();
    expect(screen.getByText('2 times')).toBeTruthy();
    expect(
      screen.getByRole('radio', { name: 'Library' }).props.accessibilityState
        ?.selected,
    ).toBe(true);

    await fireEvent.press(screen.getByRole('radio', { name: '4 of 5' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Dorm' }));
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Done' }));
    });

    await waitFor(() => {
      const saved = dataStore
        .getSnapshot()
        .studySessions.find((session) => session.startedAt === sessionStart);
      expect(saved?.focus).toBe(4);
      expect(saved?.location).toBe('dorm');
    });
    expect(router.navigate).toHaveBeenCalledWith('/');
  });
});
