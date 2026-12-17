import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { colors, radii, spacing } from '@/theme/tokens';

type Props = {
  text: string;
  role: 'user' | 'assistant';
};

export function ChatBubble({ text, role }: Props) {
  const user = role === 'user';
  return (
    <View style={[styles.row, user && styles.userRow]}>
      <View style={[styles.bubble, user ? styles.userBubble : styles.answerBubble]}>
        <AppText style={user ? styles.userText : undefined}>{text}</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    marginVertical: spacing.xs,
  },
  userRow: {
    justifyContent: 'flex-end',
  },
  bubble: {
    maxWidth: '88%',
    paddingHorizontal: spacing.card,
    paddingVertical: spacing.md,
    borderRadius: radii.card,
  },
  userBubble: {
    backgroundColor: colors.ink,
  },
  answerBubble: {
    backgroundColor: colors.card,
    borderColor: colors.line,
    borderWidth: 1,
  },
  userText: {
    color: colors.white,
  },
});
