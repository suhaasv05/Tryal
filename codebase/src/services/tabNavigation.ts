import type { TabId } from '@/components/TabBar';

const tabOrder: TabId[] = ['today', 'experiments', 'results'];

export function isTabSwipe(dx: number, dy: number) {
  return Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4;
}

export function getTabSwipeDestination(
  current: TabId,
  dx: number,
  dy: number,
): TabId | null {
  if (!isTabSwipe(dx, dy)) {
    return null;
  }
  const currentIndex = tabOrder.indexOf(current);
  const nextIndex = currentIndex + (dx < 0 ? 1 : -1);
  return tabOrder[nextIndex] ?? null;
}
