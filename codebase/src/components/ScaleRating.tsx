import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { colors, layout, radii, spacing } from '@/theme/tokens';

type Props = {
  value: number | null;
  onChange: (value: number) => void;
  lowLabel: string;
  highLabel: string;
};

export function ScaleRating({
  value,
  onChange,
  lowLabel,
  highLabel,
}: Props) {
  return (
    <View>
      <View style={styles.row}>
        {[1, 2, 3, 4, 5].map((rating) => {
          const selected = rating === value;
          return (
            <Pressable
              key={rating}
              accessibilityRole="radio"
              accessibilityLabel={`${rating} of 5`}
              accessibilityState={{ selected }}
              onPress={() => onChange(rating)}
              style={[styles.rating, selected && styles.selected]}
            >
              <AppText
                variant="number"
                style={selected ? styles.selectedText : undefined}
              >
                {rating}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.labels}>
        <AppText variant="label" muted>
          {lowLabel}
        </AppText>
        <AppText variant="label" muted>
          {highLabel}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  rating: {
    flex: 1,
    minHeight: layout.choiceHeight + 2,
    borderRadius: radii.choice,
    borderColor: colors.outline,
    borderWidth: 1.5,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: {
    backgroundColor: colors.accentTint,
    borderColor: colors.accentTint,
  },
  selectedText: {
    color: colors.accentDark,
  },
  labels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
  },
});
