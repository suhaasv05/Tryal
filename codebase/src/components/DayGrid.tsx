import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { colors, layout, radii, spacing } from '@/theme/tokens';
import type { Condition } from '@/types/models';

export type DayCell = {
  index: number;
  condition: Condition;
  status: 'past' | 'today' | 'future';
  logged: boolean;
};

type Props = {
  cells: DayCell[];
};

export function DayGrid({ cells }: Props) {
  return (
    <View style={styles.grid}>
      {cells.map((cell) => {
        const on = cell.condition === 'on';
        const backgroundColor =
          cell.status === 'past'
            ? on
              ? colors.accent
              : colors.offDone
            : on
              ? colors.accentTint
              : colors.card;
        return (
          <View
            key={cell.index}
            style={[
              styles.cell,
              { backgroundColor },
              cell.status === 'today' && styles.today,
            ]}
          >
            <AppText
              variant="label"
              style={
                on && cell.status === 'past'
                  ? styles.pastOnText
                  : on
                    ? styles.futureOnText
                    : undefined
              }
            >
              {cell.index + 1}
            </AppText>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  cell: {
    width: '12%',
    minWidth: layout.minTouchTarget,
    aspectRatio: 1,
    borderRadius: radii.choice,
    borderColor: colors.outline,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  today: {
    borderColor: colors.ink,
    borderWidth: 2,
  },
  pastOnText: {
    color: colors.white,
  },
  futureOnText: {
    color: colors.accentDark,
  },
});
