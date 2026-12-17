import { router, Tabs, usePathname } from 'expo-router';
import { useMemo } from 'react';
import { PanResponder, View } from 'react-native';
import { TabBar, type TabId } from '@/components/TabBar';
import {
  getTabSwipeDestination,
  isTabSwipe,
} from '@/services/tabNavigation';
import { colors } from '@/theme/tokens';

export default function TabLayout() {
  const pathname = usePathname();
  const selected: TabId = pathname.startsWith('/experiments')
    ? 'experiments'
    : pathname.startsWith('/results')
      ? 'results'
      : 'today';
  const panResponder = useMemo(
      () =>
        PanResponder.create({
            onMoveShouldSetPanResponder: (_event, gesture) =>
              isTabSwipe(gesture.dx, gesture.dy),
          onPanResponderRelease: (_event, gesture) => {
              const next = getTabSwipeDestination(
                selected,
                gesture.dx,
                gesture.dy,
              );
            if (next) {
              router.navigate(next === 'today' ? '/' : `/${next}`);
            }
          },
        }),
      [selected],
  );

  return (
      <View
        {...panResponder.panHandlers}
        style={{ flex: 1, backgroundColor: colors.paper }}
      >
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarStyle: { display: 'none' },
        }}
      >
        <Tabs.Screen name="index" />
        <Tabs.Screen name="experiments" />
        <Tabs.Screen name="results" />
      </Tabs>
      <TabBar
        selected={selected}
        onSelect={(tab) => {
          router.navigate(tab === 'today' ? '/' : `/${tab}`);
        }}
      />
    </View>
  );
}
