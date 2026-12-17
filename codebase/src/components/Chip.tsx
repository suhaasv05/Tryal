import { Pressable, StyleSheet } from 'react-native';
import { AppText } from '@/components/AppText';
import { colors, layout, radii, spacing } from '@/theme/tokens';

type Props = {
  label: string;
  selected?: boolean;
  onPress?: () => void;
};

export function Chip({ label, selected = false, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, selected && styles.selected]}
    >
      <AppText
        variant="label"
        style={selected ? styles.selectedText : undefined}
      >
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: layout.chipHeight,
    borderRadius: radii.chip,
    borderWidth: 1.5,
    borderColor: colors.outline,
    backgroundColor: colors.paper,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  selectedText: {
    color: colors.white,
  },
});
