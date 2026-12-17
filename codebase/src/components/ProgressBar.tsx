import { StyleSheet, View } from 'react-native';
import { colors, radii } from '@/theme/tokens';

type Props = {
  progress: number;
};

export function ProgressBar({ progress }: Props) {
  const bounded = Math.min(1, Math.max(0, progress));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(bounded * 100) }}
      style={styles.track}
    >
      <View style={[styles.fill, { width: `${bounded * 100}%` }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 8,
    borderRadius: radii.chip,
    backgroundColor: colors.offDone,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radii.chip,
    backgroundColor: colors.accent,
  },
});
