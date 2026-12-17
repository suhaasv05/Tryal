import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { colors, radii, spacing } from '@/theme/tokens';
import type { Label } from '@/types/models';

type Props = {
  label: Label;
};

const labelText: Record<Label, string> = {
  strong: 'Strong evidence',
  some: 'Some evidence',
  inconclusive: 'Inconclusive',
  no_effect: 'Likely no effect',
};

export function Badge({ label }: Props) {
  const strong = label === 'strong';
  const some = label === 'some';
  return (
    <View
      style={[
        styles.badge,
        strong ? styles.strong : some ? styles.some : styles.neutral,
      ]}
    >
      <AppText
        variant="label"
        style={[
          styles.text,
          strong ? styles.strongText : some ? styles.someText : styles.neutralText,
        ]}
      >
        {labelText[label]}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderRadius: radii.chip,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  strong: {
    backgroundColor: colors.accentTint,
  },
  some: {
    backgroundColor: colors.amberBg,
  },
  neutral: {
    backgroundColor: colors.offDone,
  },
  text: {
    lineHeight: 18,
  },
  strongText: {
    color: colors.accentDark,
  },
  someText: {
    color: colors.amberText,
  },
  neutralText: {
    color: colors.body,
  },
});
