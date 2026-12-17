import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { colors, spacing } from '@/theme/tokens';
import type { Condition } from '@/types/models';

type Point = {
  value: number | null;
  condition: Condition;
};

type Props = {
  label: string;
  points: Point[];
  average: number;
  unit?: string;
};

export function DotStrip({ label, points, average, unit = '' }: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <AppText>{label}</AppText>
        <AppText variant="number">
          {average.toFixed(1)}
          {unit}
        </AppText>
      </View>
      <View style={styles.dots}>
        {points.map((point, index) => (
          <View
            key={`${point.condition}-${index}`}
            style={[
              styles.dot,
              point.condition === 'on' ? styles.filled : styles.hollow,
              point.value === null && styles.missing,
            ]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dots: {
    minHeight: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  filled: {
    backgroundColor: colors.accent,
  },
  hollow: {
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.outline,
  },
  missing: {
    opacity: 0.35,
  },
});
