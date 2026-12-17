import { StyleSheet, Text, View } from 'react-native';
import { colors, spacing, typeScale } from '@/theme/tokens';

type Props = {
  title: string;
  detail: string;
};

export function PlaceholderScreen({ title, detail }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.detail}>{detail}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.screenHorizontal,
    backgroundColor: colors.paper,
  },
  title: {
    ...typeScale.display,
    color: colors.ink,
    marginBottom: spacing.sm,
  },
  detail: {
    ...typeScale.body,
    color: colors.muted,
  },
});
