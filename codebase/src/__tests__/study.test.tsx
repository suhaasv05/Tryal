import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react-native';
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { router } from 'expo-router';
import StudyScreen from '@/app/study';
import { createSeedState } from '@/data/seed';
import { dataStore } from '@/services/store';

jest.mock('expo-router', () => ({
  router: {
    back: jest.fn(),
    navigate: jest.fn(),
    push: jest.fn(),
  },
  useLocalSearchParams: () => ({
    experimentId: 'experiment-library-finished',
    assignmentIndex: '3',
  }),
}));

describe('StudyScreen', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await dataStore.replaceState(createSeedState(new Date()));
  });

  afterEach(async () => {
    await cleanup();
  });

  it('persists pause state, resumes the timer, and saves the completed session', async () => {
    const screen = await render(<StudyScreen />);

    await waitFor(() => {
      expect(
        dataStore.getSnapshot().studySessions.some(
          (session) =>
            session.experimentId === 'experiment-library-finished' &&
            session.assignmentIndex === 3 &&
            session.endedAt === null,
        ),
      ).toBe(true);
    });
    expect(screen.getByText('Library')).toBeTruthy();

    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Pause' }));
    });
    let active = dataStore
      .getSnapshot()
      .studySessions.find(
        (session) =>
          session.experimentId === 'experiment-library-finished' &&
          session.assignmentIndex === 3 &&
          session.endedAt === null,
      );
    expect(active?.pausedAt).toBeTruthy();
    expect(active?.pauses).toBe(1);

    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Resume' }));
    });
    active = dataStore
      .getSnapshot()
      .studySessions.find(
        (session) =>
          session.experimentId === 'experiment-library-finished' &&
          session.assignmentIndex === 3 &&
          session.endedAt === null,
      );
    expect(active?.pausedAt).toBeNull();
    expect(active?.pausedMs).toBeGreaterThanOrEqual(0);

    await act(async () => {
      await fireEvent.press(
        screen.getByRole('button', { name: 'End session' }),
      );
    });
    expect(
      dataStore
        .getSnapshot()
        .studySessions.some(
          (session) =>
            session.experimentId === 'experiment-library-finished' &&
            session.assignmentIndex === 3 &&
            session.endedAt !== null,
        ),
    ).toBe(true);
    expect(router.push).toHaveBeenCalledWith(
      expect.objectContaining({ pathname: '/study/end' }),
    );
  });
});
