import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ChoiceRow } from '@/components/ChoiceRow';
import { Eyebrow } from '@/components/Eyebrow';
import { ScaleRating } from '@/components/ScaleRating';
import { useAppState } from '@/hooks/useAppState';
import { dataStore } from '@/services/store';
import { colors, spacing } from '@/theme/tokens';
import type { StudyLocation, StudySession } from '@/types/models';

const locationOptions = [
  { value: 'library', label: 'Library' },
  { value: 'dorm', label: 'Dorm' },
  { value: 'other', label: 'Other' },
] as const;

function durationMinutes(session: StudySession) {
  if (!session.endedAt) {
    return 0;
  }
  const total = Date.parse(session.endedAt) - Date.parse(session.startedAt);
  return Number.isFinite(total)
    ? Math.max(0, Math.floor((total - session.pausedMs) / 60_000))
    : 0;
}

export default function StudyEndScreen() {
  const params = useLocalSearchParams<{
    experimentId?: string;
    assignmentIndex?: string;
    startedAt?: string;
  }>();
  const experimentId = Array.isArray(params.experimentId)
    ? params.experimentId[0]
    : params.experimentId;
  const startedAt = Array.isArray(params.startedAt)
    ? params.startedAt[0]
    : params.startedAt;
  const rawIndex = Array.isArray(params.assignmentIndex)
    ? params.assignmentIndex[0]
    : params.assignmentIndex;
  const assignmentIndex = rawIndex === undefined ? undefined : Number(rawIndex);
  const state = useAppState();
  const session = state.studySessions.find(
    (item) =>
      item.experimentId === experimentId &&
      item.assignmentIndex === assignmentIndex &&
      item.startedAt === startedAt,
  );
  const experiment = state.experiments.find(
    (item) => item.id === session?.experimentId,
  );
  const template = state.templates.find(
    (item) => item.id === experiment?.templateId,
  );
  const assignment = experiment?.assignments.find(
    (item) => item.index === session?.assignmentIndex,
  );
  const plannedLocation: StudyLocation =
    assignment?.condition === 'on'
      ? 'library'
      : assignment?.condition === 'off'
        ? 'dorm'
        : 'other';
  const [focus, setFocus] = useState<number | null>(session?.focus ?? null);
  const [location, setLocation] = useState<StudyLocation>(
    session?.location ?? plannedLocation,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!session || !template || !session.endedAt) {
    return (
      <View style={styles.empty}>
        <AppText variant="title">Session details are unavailable</AppText>
        <Button
          label="Return to Today"
          onPress={() => router.navigate('/')}
          style={styles.doneButton}
        />
      </View>
    );
  }

  const completedSession = session;
  const minutes = durationMinutes(completedSession);
  const locationLabel =
    location === 'library' ? 'Library' : location === 'dorm' ? 'Dorm' : 'Other';

  async function finishSession() {
    if (!focus || busy) {
      return;
    }

    setBusy(true);
    setError(null);
    try {
      await dataStore.saveStudySession({
        ...completedSession,
        focus,
        location,
      });
      router.navigate('/');
    } catch (cause: unknown) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Unable to save your study session.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Eyebrow>{`Session ${completedSession.assignmentIndex + 1} of ${template.minUnits} · ${locationLabel}`}</Eyebrow>
        <AppText variant="display">Session saved</AppText>
        <AppText muted>One question and you’re done.</AppText>
      </View>

      <View style={styles.stats}>
        <Card style={styles.stat}>
          <AppText variant="label" muted>
            Time studied
          </AppText>
          <AppText variant="number">{minutes} min</AppText>
        </Card>
        <Card style={styles.stat}>
          <AppText variant="label" muted>
            Paused
          </AppText>
          <AppText variant="number">{completedSession.pauses} times</AppText>
        </Card>
      </View>

      <Card style={styles.questionCard}>
        <AppText variant="title">How focused were you?</AppText>
        <ScaleRating
          value={focus}
          onChange={setFocus}
          lowLabel="Distracted"
          highLabel="Locked in"
        />
      </Card>

      <Card style={styles.questionCard}>
        <AppText variant="title">Where did you actually study?</AppText>
        <AppText variant="label" muted>
          Pre-filled from the plan. Change it if you moved.
        </AppText>
        <ChoiceRow<StudyLocation>
          options={[...locationOptions]}
          value={location}
          onChange={setLocation}
        />
      </Card>

      {error && (
        <AppText variant="label" style={styles.error}>
          {error}
        </AppText>
      )}
      <Button
        label={busy ? 'Saving…' : 'Done'}
        disabled={!focus || busy}
        onPress={() => void finishSession()}
        style={styles.doneButton}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.screenHorizontal,
    paddingTop: spacing.pushedTop,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  header: {
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  stats: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  stat: {
    flex: 1,
    minHeight: 100,
    justifyContent: 'space-between',
  },
  questionCard: {
    gap: spacing.md,
  },
  error: {
    color: colors.amberText,
  },
  doneButton: {
    marginTop: spacing.xs,
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.screenHorizontal,
  },
});
