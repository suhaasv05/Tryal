import { Pressable, StyleSheet, View } from 'react-native';
import { Path, Rect, Svg } from 'react-native-svg';
import { AppText } from '@/components/AppText';
import { colors, fonts, layout, spacing } from '@/theme/tokens';

export type TabId = 'today' | 'experiments' | 'results';

const tabs: { id: TabId; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'experiments', label: 'Experiments' },
  { id: 'results', label: 'Results' },
];

type Props = {
  selected: TabId;
  onSelect: (tab: TabId) => void;
};

export function TabBar({ selected, onSelect }: Props) {
  return (
    <View style={styles.bar}>
      {tabs.map((tab) => {
        const active = selected === tab.id;
        return (
          <Pressable
            key={tab.id}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(tab.id)}
            style={styles.tab}
          >
            <TabIcon name={tab.id} color={active ? colors.accent : colors.muted} />
            <AppText
              variant="label"
              style={[styles.label, active && styles.active]}
            >
              {tab.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

function TabIcon({ name, color }: { name: TabId; color: string }) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
      {name === 'today' ? (
        <>
          <Rect
            x={3}
            y={5}
            width={18}
            height={16}
            rx={2}
            stroke={color}
            strokeWidth={1.8}
          />
          <Path
            d="M3 10h18M8 3v4M16 3v4"
            stroke={color}
            strokeWidth={1.8}
            strokeLinecap="round"
          />
        </>
      ) : name === 'experiments' ? (
        <Path
          d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3"
          stroke={color}
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <Path
          d="M5 20V11M12 20V5M19 20v-6M3 20h18"
          stroke={color}
          strokeWidth={1.8}
          strokeLinecap="round"
        />
      )}
    </Svg>
  );
}

const styles = StyleSheet.create({
  bar: {
    height: layout.tabBarHeight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: spacing.sm,
    backgroundColor: colors.card,
    borderTopColor: colors.line,
    borderTopWidth: 1,
  },
  tab: {
    flex: 1,
    minHeight: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  label: {
    fontFamily: fonts.label,
    color: colors.muted,
  },
  active: {
    color: colors.accent,
  },
});
