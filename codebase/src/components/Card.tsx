import { StyleSheet, View, type ViewProps } from 'react-native';
import { colors, radii, spacing } from '@/theme/tokens';

type Props = ViewProps & {
  padded?: boolean;
};

export function Card({ padded = true, style, ...props }: Props) {
  return (
    <View
      {...props}
      style={[styles.card, padded && styles.padded, style]}
    />
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: radii.card,
  },
  padded: {
    padding: spacing.card,
  },
});
