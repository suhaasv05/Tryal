import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react-native';
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { router } from 'expo-router';
import ResultsScreen from '@/app/(tabs)/results';
import ResultDetailsScreen from '@/app/results/[id]';
import { createSeedState } from '@/data/seed';
import { dataStore } from '@/services/store';

const mockParams: { id: string } = {
  id: 'experiment-phone-out-finished',
};

jest.mock('expo-router', () => ({
  router: {
    back: jest.fn(),
    navigate: jest.fn(),
    push: jest.fn(),
  },
  useLocalSearchParams: () => mockParams,
}));

describe('results screens', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    mockParams.id = 'experiment-phone-out-finished';
    await dataStore.replaceState(createSeedState(new Date()));
  });

  afterEach(async () => {
    await cleanup();
  });

  it('shows live progress and engine-derived finished summaries', async () => {
    const screen = await render(<ResultsScreen />);
    expect(screen.getByText('6/14')).toBeTruthy();
    expect(
      screen.getByText('First result in about 8 days, if the data is clear by then.'),
    ).toBeTruthy();
    expect(screen.getByText('Some evidence')).toBeTruthy();
    expect(screen.getByText('+18 min sleep')).toBeTruthy();
    expect(
      screen.getByText("+19% energy score vs. normal days' average"),
    ).toBeTruthy();
    expect(
      screen.getByText("+10% focus score vs. dorm sessions' average"),
    ).toBeTruthy();

    await fireEvent.press(
      screen.getByRole('button', {
        name: 'View result for Phone out of bedroom',
      }),
    );
    expect(router.push).toHaveBeenCalledWith(
      expect.objectContaining({
        pathname: '/results/[id]',
        params: { id: 'experiment-phone-out-finished' },
      }),
    );
  });

  it('shows computed comparison data and persists the next-step choice', async () => {
    const screen = await render(<ResultDetailsScreen />);
    expect(screen.getByText('+18 min')).toBeTruthy();
    expect(
      screen.getByText('80% chance of a meaningful improvement. Likely range: +2 to +34 min.'),
    ).toBeTruthy();
    expect(
      screen.getByText(
        'You followed the assigned phone-out night on 8 of 9 assigned nights.',
      ),
    ).toBeTruthy();

    await waitFor(() => {
      expect(
        screen.getByText(/You saw about \+18\.0 minutes/),
      ).toBeTruthy();
    });

    await fireEvent.press(
      screen.getByRole('button', { name: 'Ask a question about this result' }),
    );
    expect(router.push).toHaveBeenCalledWith(
      expect.objectContaining({
        pathname: '/results/[id]/ask',
        params: { id: 'experiment-phone-out-finished' },
      }),
    );

    await act(async () => {
      await fireEvent.press(
        screen.getByRole('button', { name: 'Run 7 more nights' }),
      );
    });
    expect(
      dataStore.getSnapshot().decisions['experiment-phone-out-finished'],
    ).toBe('run_more');
    expect(screen.getByText(/Saved\. We’ll plan 7 more nights/)).toBeTruthy();
  });

  it('explains energy percentages against baseline ratings out of five', async () => {
    mockParams.id = 'experiment-morning-walk-finished';
    const screen = await render(<ResultDetailsScreen />);

    expect(screen.getByText('+19%')).toBeTruthy();
    expect(
      screen.getByText(
        'higher energy score on walk days than on normal days',
      ),
    ).toBeTruthy();
    expect(screen.getByText('3.8 / 5')).toBeTruthy();
    expect(screen.getByText('3.2 / 5')).toBeTruthy();
    expect(screen.queryByText('+0.62')).toBeNull();
  });

  it('avoids a numeric benefit claim for inconclusive experiments', async () => {
    mockParams.id = 'experiment-library-finished';
    await dataStore.replaceState(createSeedState(new Date()));
    const screen = await render(<ResultDetailsScreen />);
    expect(screen.getByText('Inconclusive')).toBeTruthy();
    expect(screen.getByText('Not enough data yet')).toBeTruthy();
    expect(screen.queryByText('+0.33')).toBeNull();
  });

  it('uses no-effect wording without claiming a benefit', async () => {
    mockParams.id = 'experiment-phone-out-finished';
    const state = createSeedState(new Date());
    const experiment = state.experiments.find(
      (item) => item.id === mockParams.id,
    )!;
    const indexes = { on: 0, off: 0 };
    const checkIns = state.checkIns.map((checkIn) => {
      if (checkIn.experimentId !== experiment.id) {
        return checkIn;
      }
      const condition = experiment.assignments.find(
        (assignment) => assignment.index === checkIn.assignmentIndex,
      )?.condition;
      if (condition !== 'on' && condition !== 'off') {
        return checkIn;
      }
      const value = 400 + indexes[condition]++ / 10;
      return { ...checkIn, sleepMinutes: value };
    });
    await dataStore.replaceState({ ...state, checkIns });
    const screen = await render(<ResultDetailsScreen />);

    expect(screen.getByText('Likely no effect')).toBeTruthy();
    expect(screen.getByText('No meaningful benefit found')).toBeTruthy();
    expect(
      screen.getAllByText(
        'The result suggests this habit probably did not make a meaningful difference for you.',
      ),
    ).toHaveLength(2);
    expect(screen.queryByText(/more sleep on phone-out nights/)).toBeNull();
  });
});
