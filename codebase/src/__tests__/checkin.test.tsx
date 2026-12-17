import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import CheckInScreen from '@/app/checkin';
import { createSeedState } from '@/data/seed';
import { dataStore } from '@/services/store';
import type { CheckIn } from '@/types/models';

jest.mock('expo-router', () => ({
  router: { back: jest.fn() },
  Stack: { Screen: () => null },
}));

describe('CheckInScreen', () => {
  beforeEach(async () => {
    const seed = createSeedState(new Date());
    await dataStore.replaceState({
      ...seed,
      checkIns: seed.checkIns.map((checkIn) =>
        checkIn.experimentId === 'experiment-caffeine-active'
          ? { ...checkIn, sleepMinutes: undefined, sleepSource: undefined }
          : checkIn,
      ),
    });
  });

  it('requires answers, saves manual sleep, and replaces the same assignment', async () => {
    const screen = await render(<CheckInScreen />);
    const saveButton = screen.getByRole('button', { name: 'Save check-in' });
    expect(saveButton.props.accessibilityState?.disabled).toBe(true);

    await fireEvent.press(screen.getByRole('radio', { name: 'Yes' }));
    const fourRatings = screen.getAllByRole('radio', { name: '4 of 5' });
    await fireEvent.press(fourRatings[0]!);
    await fireEvent.press(fourRatings[1]!);
    await fireEvent.changeText(screen.getByLabelText('Hours'), '7');
    await fireEvent.changeText(screen.getByLabelText('Minutes'), '12');
    expect(saveButton.props.accessibilityState?.disabled).toBe(false);

    await act(async () => {
      await fireEvent.press(saveButton);
    });

    await waitFor(() => {
      const saved = dataStore
        .getSnapshot()
        .checkIns.filter(
          (checkIn) =>
            checkIn.experimentId === 'experiment-caffeine-active' &&
            checkIn.assignmentIndex === 5,
        );
      expect(saved).toHaveLength(1);
      expect(saved[0]?.sleepMinutes).toBe(432);
      expect(saved[0]?.sleepSource).toBe('manual');
      expect(saved[0]?.compliance).toBe('yes');
    });
  });

  it('pre-fills a previously saved check-in when reopened', async () => {
    const experiment = dataStore
      .getSnapshot()
      .experiments.find((item) => item.status === 'active')!;
    const assignment = experiment.assignments[5]!;
    const saved: CheckIn = {
      experimentId: experiment.id,
      assignmentIndex: assignment.index,
      date: assignment.date,
      compliance: 'no',
      ratings: { rested: 2, energy: 5 },
      sleepMinutes: 456,
      sleepSource: 'watch',
      note: 'Late study session',
    };
    await dataStore.saveCheckIn(saved);

    const screen = await render(<CheckInScreen />);

    await waitFor(() => {
      expect(
        screen.getByRole('radio', { name: 'No' }).props.accessibilityState
          ?.selected,
      ).toBe(true);
      expect(
        screen.getByText('Sleep last night: 7h 36m, synced'),
      ).toBeTruthy();
    });
    expect(
      screen.getAllByRole('radio', { name: '2 of 5' })[0]?.props
        .accessibilityState?.selected,
    ).toBe(true);
    expect(
      screen.getAllByRole('radio', { name: '5 of 5' })[1]?.props
        .accessibilityState?.selected,
    ).toBe(true);
    expect(screen.getByLabelText('Anything unusual today? (optional)').props.value).toBe(
      'Late study session',
    );
  });
});
