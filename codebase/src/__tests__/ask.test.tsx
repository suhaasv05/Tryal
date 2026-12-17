import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react-native';
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { router } from 'expo-router';
import AskResultScreen from '@/app/results/[id]/ask';
import { createSeedState } from '@/data/seed';
import { dataStore } from '@/services/store';

jest.mock('expo-router', () => ({
  router: {
    back: jest.fn(),
    navigate: jest.fn(),
    push: jest.fn(),
  },
  useLocalSearchParams: () => ({ id: 'experiment-phone-out-finished' }),
}));

describe('AskResultScreen', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await dataStore.replaceState(createSeedState(new Date(2026, 11, 14, 12)));
  });

  afterEach(async () => {
    await cleanup();
  });

  it('answers a suggestion after a short delay and supports typed questions', async () => {
    const screen = await render(<AskResultScreen />);
    expect(
      screen.getByText('Answers use only this experiment’s numbers. Not medical advice.'),
    ).toBeTruthy();

    await fireEvent.press(
      screen.getByRole('button', { name: 'Why isn’t this certain?' }),
    );
    expect(screen.getByText('Thinking…')).toBeTruthy();
    await waitFor(() => {
      expect(
        screen.getByText(
          'The likely range is +1.8 minutes to +34.2 minutes. A wide range means there is still uncertainty.',
        ),
      ).toBeTruthy();
    });
    await waitFor(() => {
      expect(screen.queryByText('Thinking…')).toBeNull();
    });

    await fireEvent.changeText(
      screen.getByLabelText('Ask a question'),
      'What counted as a unit?',
    );
    expect(
      screen.getByRole('button', { name: 'Send' }).props.accessibilityState
        ?.disabled,
    ).toBe(false);
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Send' }));
    });
    await waitFor(() => {
      expect(
        screen.getByText(
          'This experiment compares assigned nights with an outcome recorded.',
        ),
      ).toBeTruthy();
    });
    expect(screen.getByText('What counted as a unit?')).toBeTruthy();
    expect(router.back).not.toHaveBeenCalled();
  });
});
