import {
  act,
  cleanup,
  fireEvent,
  render,
  waitFor,
} from '@testing-library/react-native';
import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
import TodayScreen from '@/app/(tabs)/index';
import { createSeedState } from '@/data/seed';
import { dataStore } from '@/services/store';
import type { CheckIn } from '@/types/models';

describe('TodayScreen', () => {
  beforeEach(async () => {
    await dataStore.replaceState(createSeedState(new Date()));
  });

  afterEach(async () => {
    await cleanup();
  });

  it('shows seeded day, schedule, and sleep data from services', async () => {
    const { getByText } = await render(<TodayScreen />);

    expect(getByText(/DAY 6 OF 14/)).toBeTruthy();
    expect(getByText('5 of 14 days logged')).toBeTruthy();
    expect(getByText('5 / 6')).toBeTruthy();
    await waitFor(() => expect(getByText('7h 12m')).toBeTruthy());
  });

  it('updates the logged count when today is checked in', async () => {
    const state = dataStore.getSnapshot();
    const experiment = state.experiments.find(
      (item) => item.status === 'active',
    )!;
    const assignment = experiment.assignments[5]!;
    const checkIn: CheckIn = {
      experimentId: experiment.id,
      assignmentIndex: assignment.index,
      date: assignment.date,
      compliance: 'yes',
      ratings: { rested: 4, energy: 4 },
    };
    const { getByText } = await render(<TodayScreen />);

    await act(async () => dataStore.saveCheckIn(checkIn));

    expect(getByText('6 of 14 days logged')).toBeTruthy();
    expect(getByText("Edit today's check-in")).toBeTruthy();
  });

  it('shows the empty state when no experiment is active', async () => {
    const state = dataStore.getSnapshot();
    await dataStore.replaceState({
      ...state,
      experiments: state.experiments.map((experiment) =>
        experiment.status === 'active'
          ? { ...experiment, status: 'finished' }
          : experiment,
      ),
    });
    const { getByText } = await render(<TodayScreen />);

    expect(getByText('No experiment running')).toBeTruthy();
    expect(getByText('Explore experiments')).toBeTruthy();
  });

  it('requires confirmation before restoring the seeded demo data', async () => {
    const state = dataStore.getSnapshot();
    await dataStore.replaceState({
      ...state,
      decisions: { 'experiment-phone-out-finished': 'keep_habit' },
    });
    const screen = await render(<TodayScreen />);

    await fireEvent(
      screen.getByRole('button', { name: 'Reset demo data' }),
      'longPress',
    );
    expect(screen.getByText('Reset demo data?')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
    expect(
      dataStore.getSnapshot().decisions['experiment-phone-out-finished'],
    ).toBe('keep_habit');

    await fireEvent(
      screen.getByRole('button', { name: 'Reset demo data' }),
      'longPress',
    );
    await act(async () => {
      await fireEvent.press(
        screen.getByRole('button', { name: 'Reset demo' }),
      );
    });
    await waitFor(() => {
      expect(dataStore.getSnapshot().decisions).toEqual({});
    });
  });
});
