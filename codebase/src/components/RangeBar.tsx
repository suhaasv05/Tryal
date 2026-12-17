import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';
import { AppText } from '@/components/AppText';
import { colors, spacing } from '@/theme/tokens';

type Props = {
  effect: number;
  ciLow: number;
  ciHigh: number;
  minEffect: number;
  unit: string;
};

export function RangeBar({ effect, ciLow, ciHigh, minEffect, unit }: Props) {
  const low = Math.min(ciLow, 0, minEffect);
  const high = Math.max(ciHigh, 0, minEffect);
  const padding = Math.max((high - low) * 0.12, 1);
  const min = low - padding;
  const max = high + padding;
  const x = (value: number) => 12 + ((value - min) / (max - min)) * 276;

  return (
    <View style={styles.container}>
      <Svg width="100%" height={44} viewBox="0 0 300 44">
        <Line
          x1={12}
          y1={22}
          x2={288}
          y2={22}
          stroke={colors.line}
          strokeWidth={2}
        />
        <Line
          x1={x(0)}
          y1={10}
          x2={x(0)}
          y2={34}
          stroke={colors.muted}
          strokeWidth={1.5}
        />
        <Line
          x1={x(minEffect)}
          y1={8}
          x2={x(minEffect)}
          y2={36}
          stroke={colors.ink}
          strokeWidth={1.5}
          strokeDasharray="3 3"
        />
        <Line
          x1={x(ciLow)}
          y1={22}
          x2={x(ciHigh)}
          y2={22}
          stroke={colors.accentTint}
          strokeWidth={9}
          strokeLinecap="round"
        />
        <Circle cx={x(effect)} cy={22} r={6} fill={colors.accent} />
      </Svg>
      <View style={styles.axis}>
        <AppText variant="label" muted>
          {formatAxis(min)}
        </AppText>
        <AppText variant="label" muted>
          0
        </AppText>
        <AppText variant="label" muted>
          {formatAxis(max)} {unit}
        </AppText>
      </View>
    </View>
  );
}

function formatAxis(value: number) {
  return `${value > 0 ? '+' : ''}${Math.round(value)}`;
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xs,
  },
  axis: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});
