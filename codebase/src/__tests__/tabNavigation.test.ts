import { describe, expect, it } from '@jest/globals';
import { getTabSwipeDestination, isTabSwipe } from '@/services/tabNavigation';

describe('tab swipe navigation', () => {
  it('moves one tab left or right and stops at the ends', () => {
    expect(getTabSwipeDestination('today', -100, 10)).toBe('experiments');
    expect(getTabSwipeDestination('experiments', -100, 10)).toBe('results');
    expect(getTabSwipeDestination('results', 100, 10)).toBe('experiments');
    expect(getTabSwipeDestination('today', 100, 10)).toBeNull();
  });

  it('ignores short and mostly vertical gestures', () => {
    expect(isTabSwipe(40, 0)).toBe(false);
    expect(isTabSwipe(80, 90)).toBe(false);
    expect(getTabSwipeDestination('today', 40, 0)).toBeNull();
  });
});
