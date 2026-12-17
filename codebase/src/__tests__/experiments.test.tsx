import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react-native';
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { router } from 'expo-router';
import ExperimentsScreen from '@/app/(tabs)/experiments';
import ExperimentDetailsScreen from '@/app/experiments/[id]';
import { createSeedState } from '@/data/seed';
import { dataStore } from '@/services/store';

jest.mock('expo-router', () => ({
  router: {
    back: jest.fn(),
    navigate: jest.fn(),
    push: jest.fn(),
  },
  useLocalSearchParams: () => ({ id: 'morning-walk' }),
}));

describe('experiment library and details', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await dataStore.replaceState(createSeedState(new Date()));
  });

  afterEach(async () => {
    await cleanup();
  });

  it('filters templates by goal while retaining a matching running experiment', async () => {
    const screen = await render(<ExperimentsScreen />);
    expect(screen.getByText('2pm caffeine cutoff')).toBeTruthy();
    expect(screen.getByText('Morning walk')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Sleep' }));
    expect(screen.getByText('2pm caffeine cutoff')).toBeTruthy();
    expect(screen.queryByText('Morning walk')).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Energy' }));
    expect(screen.queryByText('2pm caffeine cutoff')).toBeNull();
    expect(screen.getByText('Morning walk')).toBeTruthy();
  });

  it('starts an experiment with a generated max-length schedule', async () => {
    const state = dataStore.getSnapshot();
    await dataStore.replaceState({
      ...state,
      experiments: state.experiments.map((experiment) =>
        experiment.status === 'active'
          ? { ...experiment, status: 'finished' }
          : experiment,
      ),
    });
    const screen = await render(<ExperimentDetailsScreen />);

    await act(async () => {
      await fireEvent.press(
        screen.getByRole('button', { name: 'Start experiment' }),
      );
    });

    const started = dataStore
      .getSnapshot()
      .experiments.find(
        (experiment) =>
          experiment.templateId === 'morning-walk' &&
          experiment.status === 'active',
      );
    expect(started?.assignments).toHaveLength(21);
    expect(started?.assignments[0]?.date).toBe(started?.startDate);
    expect(router.navigate).toHaveBeenCalledWith('/');
  });

  it('queues a template when another experiment is active', async () => {
    const screen = await render(<ExperimentDetailsScreen />);

    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Start it next' }));
    });

    await waitFor(() => {
      expect(
        dataStore
          .getSnapshot()
          .experiments.some(
            (experiment) =>
              experiment.templateId === 'morning-walk' &&
              experiment.status === 'queued' &&
              experiment.assignments.length === 0,
          ),
      ).toBe(true);
    });
    expect(router.back).toHaveBeenCalled();
  });
});
