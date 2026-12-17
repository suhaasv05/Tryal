import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { AppText } from '@/components/AppText';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { ChatBubble } from '@/components/ChatBubble';
import { Chip } from '@/components/Chip';
import { useAppState } from '@/hooks/useAppState';
import {
  explainer,
  guardAnswer,
} from '@/services/ai';
import { calculateExperimentResult } from '@/services/results';
import { colors, layout, radii, spacing, typeScale } from '@/theme/tokens';

const suggestions = [
  'Why isn’t this certain?',
  'Would more nights help?',
  'What should I try next?',
];

type Message = {
  role: 'user' | 'assistant';
  text: string;
};

export default function AskResultScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const state = useAppState();
  const calculated = useMemo(
    () => (id ? calculateExperimentResult(state, id) : null),
    [id, state],
  );
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      text: 'I can help explain this experiment’s result. Choose a suggestion or ask your own question.',
    },
  ]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (timer.current) {
        clearTimeout(timer.current);
      }
    };
  }, []);

  if (!calculated) {
    return (
      <View style={styles.empty}>
        <AppText variant="title">This result is unavailable</AppText>
        <Button
          label="Back to Results"
          onPress={() => router.navigate('/results')}
        />
      </View>
    );
  }

  const { template, result } = calculated;

  function sendQuestion(question = draft) {
    const text = question.trim();
    if (!text || busy) {
      return;
    }

    setMessages((current) => [...current, { role: 'user', text }]);
    setDraft('');
    setBusy(true);
    setError(null);
    timer.current = setTimeout(() => {
      void explainer
        .answer(text, result, template)
        .then((answer) => {
          if (mounted.current) {
            setMessages((current) => [
              ...current,
              { role: 'assistant', text: guardAnswer(answer, result) },
            ]);
          }
        })
        .catch((cause: unknown) => {
          if (mounted.current) {
            setError(
              cause instanceof Error
                ? cause.message
                : 'Unable to answer this question.',
            );
          }
        })
        .finally(() => {
          if (mounted.current) {
            setBusy(false);
          }
        });
    }, 600);
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to result"
            onPress={() => router.back()}
            style={styles.back}
          >
            <AppText variant="title">‹</AppText>
          </Pressable>
          <AppText variant="display">Ask about your result</AppText>
          <View style={styles.subtitle}>
            <AppText muted>{template.title}</AppText>
            <Badge label={result.label} />
          </View>
        </View>

        <View style={styles.chat}>
          {messages.map((message, index) => (
            <ChatBubble
              key={`${message.role}-${index}`}
              role={message.role}
              text={message.text}
            />
          ))}
          {busy && <ChatBubble role="assistant" text="Thinking…" />}
        </View>

        <View style={styles.suggestions}>
          {suggestions.map((suggestion) => (
            <Chip
              key={suggestion}
              label={suggestion}
              onPress={() => sendQuestion(suggestion)}
            />
          ))}
        </View>

        <View style={styles.composer}>
          <TextInput
            accessibilityLabel="Ask a question"
            value={draft}
            onChangeText={setDraft}
            onSubmitEditing={() => sendQuestion()}
            placeholder="Ask a question about your numbers"
            placeholderTextColor={colors.muted}
            returnKeyType="send"
            style={styles.input}
          />
          <Button
            label="Send"
            disabled={busy || !draft.trim()}
            onPress={() => sendQuestion()}
            style={styles.sendButton}
          />
        </View>
        {error && <AppText style={styles.error}>{error}</AppText>}
        <AppText variant="label" muted style={styles.disclaimer}>
          Answers use only this experiment’s numbers. Not medical advice.
        </AppText>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing.screenHorizontal,
    paddingTop: spacing.pushedTop,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },
  header: {
    gap: spacing.sm,
  },
  back: {
    minWidth: layout.minTouchTarget,
    minHeight: layout.minTouchTarget,
    justifyContent: 'center',
  },
  subtitle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  chat: {
    gap: spacing.xs,
  },
  suggestions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  input: {
    flex: 1,
    minHeight: layout.buttonHeight,
    borderWidth: 1,
    borderColor: colors.outline,
    borderRadius: radii.button,
    backgroundColor: colors.card,
    paddingHorizontal: spacing.md,
    color: colors.ink,
    ...typeScale.body,
  },
  sendButton: {
    minWidth: 80,
  },
  disclaimer: {
    textAlign: 'center',
  },
  error: {
    color: colors.amberText,
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.screenHorizontal,
    gap: spacing.md,
  },
});
