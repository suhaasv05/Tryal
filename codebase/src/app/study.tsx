import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Eyebrow } from '@/components/Eyebrow';
import { useAppState } from '@/hooks/useAppState';
import { useNow } from '@/hooks/useNow';
import { dataStore } from '@/services/store';
import { colors, fonts, layout, spacing, typeScale } from '@/theme/tokens';
import type { Experiment, StudySession } from '@/types/models';

const ringSize = 256;
const ringStroke = 8;
const ringRadius = (ringSize - ringStroke) / 2;
const ringCircumference = 2 * Math.PI * ringRadius;

function elapsedMilliseconds(session: StudySession, now: number) {
  const started = Date.parse(session.startedAt);
  const pausedAt = session.pausedAt ? Date.parse(session.pausedAt) : null;
  const stopped = session.endedAt
    ? Date.parse(session.endedAt)
    : pausedAt ?? now;
  if (!Number.isFinite(started) || !Number.isFinite(stopped)) {
    return 0;
  }
  const currentPause =
    !session.endedAt && pausedAt !== null
      ? Math.max(0, now - pausedAt)
      : 0;
  return Math.max(0, stopped - started - session.pausedMs - currentPause);
}

function formatElapsed(milliseconds: number) {
  const totalSeconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function formatStartTime(value: string) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) {
    return '—';
  }
  const hour = date.getHours();
  const displayHour = hour % 12 || 12;
  const minute = String(date.getMinutes()).padStart(2, '0');
  return `${displayHour}:${minute}${hour < 12 ? 'am' : 'pm'}`;
}

function getExperiment(
  experiments: Experiment[],
  experimentId: string | undefined,
) {
  if (experimentId) {
    return experiments.find((item) => item.id === experimentId);
  }
  return experiments.find((item) => item.templateId === 'library-dorm');
}

export default function StudyScreen() {
  const params = useLocalSearchParams<{
    experimentId?: string;
    assignmentIndex?: string;
  }>();
  const experimentId = Array.isArray(params.experimentId)
    ? params.experimentId[0]
    : params.experimentId;
  const rawIndex = Array.isArray(params.assignmentIndex)
    ? params.assignmentIndex[0]
    : params.assignmentIndex;
  const requestedIndex = rawIndex === undefined ? undefined : Number(rawIndex);
  const state = useAppState();
  const now = useNow();
  const experiment = getExperiment(state.experiments, experimentId);
  const template = state.templates.find(
    (item) => item.id === experiment?.templateId,
  );
  const assignmentIndex =
    requestedIndex !== undefined && Number.isInteger(requestedIndex)
      ? requestedIndex
      : 0;
  const assignment = experiment?.assignments.find(
    (item) => item.index === assignmentIndex,
  );
  const existingSession = state.studySessions.find(
    (item) =>
      item.experimentId === experiment?.id &&
      item.assignmentIndex === assignment?.index &&
      item.endedAt === null,
  );
  const [session, setSession] = useState<StudySession | null>(
    existingSession ?? null,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!experiment || !assignment || session) {
      return;
    }

    const newSession: StudySession = {
      experimentId: experiment.id,
      assignmentIndex: assignment.index,
      startedAt: new Date().toISOString(),
      endedAt: null,
      pausedMs: 0,
      pauses: 0,
      pausedAt: null,
    };
    void dataStore
      .saveStudySession(newSession)
      .then(() => setSession(newSession))
      .catch((cause: unknown) => {
        setError(
          cause instanceof Error
            ? cause.message
            : 'Unable to start the study session.',
        );
      });
  }, [assignment, experiment, session]);

  if (!experiment || !template || !assignment) {
    return (
      <View style={styles.empty}>
        <AppText variant="title">No study assignment is available</AppText>
        <Button
          label="Return to Today"
          onPress={() => router.navigate('/')}
          style={styles.emptyButton}
        />
      </View>
    );
  }

  if (!session) {
    return (
      <View style={styles.empty}>
        {error ? (
          <AppText style={styles.error}>{error}</AppText>
        ) : (
          <AppText muted>Starting your session…</AppText>
        )}
      </View>
    );
  }

  const activeSession = session;
  const paused = !!activeSession.pausedAt;
  const elapsed = elapsedMilliseconds(activeSession, now);
  const ringProgress = (elapsed % 60_000) / 60_000;
  const location =
    assignment.condition === 'on'
      ? 'Library'
      : assignment.condition === 'off'
        ? 'Dorm'
        : 'Choose a place';
  const sessionNumber = activeSession.assignmentIndex + 1;

  async function saveSession(next: StudySession) {
    setBusy(true);
    setError(null);
    try {
      await dataStore.saveStudySession(next);
      setSession(next);
    } catch (cause: unknown) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Unable to update the study session.',
      );
    } finally {
      setBusy(false);
    }
  }

  function togglePause() {
    if (busy) {
      return;
    }
    if (activeSession.pausedAt) {
      const pauseStarted = Date.parse(activeSession.pausedAt);
      const pauseLength = Number.isFinite(pauseStarted)
        ? Math.max(0, now - pauseStarted)
        : 0;
      void saveSession({
        ...activeSession,
        pausedAt: null,
        pausedMs: activeSession.pausedMs + pauseLength,
      });
    } else {
      void saveSession({
        ...activeSession,
        pausedAt: new Date(now).toISOString(),
        pauses: activeSession.pauses + 1,
      });
    }
  }

  async function endSession() {
    if (busy) {
      return;
    }
    const endedAt = new Date(now).toISOString();
    const pausedAt = activeSession.pausedAt
      ? Date.parse(activeSession.pausedAt)
      : null;
    const finalPause =
      pausedAt !== null && Number.isFinite(pausedAt)
        ? Math.max(0, now - pausedAt)
        : 0;
    const completed: StudySession = {
      ...activeSession,
      endedAt,
      pausedMs: activeSession.pausedMs + finalPause,
      pausedAt: null,
    };
    setBusy(true);
    setError(null);
    try {
      await dataStore.saveStudySession(completed);
      router.push({
        pathname: '/study/end',
        params: {
          experimentId: completed.experimentId,
          assignmentIndex: String(completed.assignmentIndex),
          startedAt: completed.startedAt,
        },
      });
    } catch (cause: unknown) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Unable to save the study session.',
      );
    } finally {
      setBusy(false);
    }
  }

  const offset = ringCircumference * (1 - ringProgress);

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.topRow}>
        <Eyebrow>{`${template.title} · Session ${sessionNumber} of ${template.minUnits}`}</Eyebrow>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Minimize study session"
          onPress={() => router.navigate('/')}
          style={styles.minimize}
        >
          <AppText variant="label">⌄</AppText>
        </Pressable>
      </View>

      <Card style={styles.placeCard}>
        <Eyebrow color={colors.accentDark}>This session’s place</Eyebrow>
        <AppText variant="title" style={styles.place}>
          {location}
        </AppText>
      </Card>

      <View
        accessibilityLabel={`Elapsed time ${formatElapsed(elapsed)}`}
        style={styles.timer}
      >
        <Svg width={ringSize} height={ringSize}>
          <Circle
            cx={ringSize / 2}
            cy={ringSize / 2}
            r={ringRadius}
            fill="none"
            stroke={colors.offDone}
            strokeWidth={ringStroke}
          />
          <Circle
            cx={ringSize / 2}
            cy={ringSize / 2}
            r={ringRadius}
            fill="none"
            stroke={colors.accent}
            strokeWidth={ringStroke}
            strokeDasharray={ringCircumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            transform={`rotate(-90 ${ringSize / 2} ${ringSize / 2})`}
          />
        </Svg>
        <View style={styles.timerValue}>
          <AppText variant="hero" style={styles.timerText}>
            {formatElapsed(elapsed)}
          </AppText>
        </View>
      </View>

      <AppText variant="label" muted style={styles.startedAt}>
        Started {formatStartTime(activeSession.startedAt)}
      </AppText>
      <AppText muted style={styles.guidance}>
        Study like you normally would. You can close the app; the session keeps
        counting.
      </AppText>

      {error && (
        <AppText variant="label" style={styles.error}>
          {error}
        </AppText>
      )}
      <View style={styles.actions}>
        <Button
          label={paused ? 'Resume' : 'Pause'}
          variant="secondary"
          disabled={busy}
          onPress={togglePause}
          style={styles.actionButton}
        />
        <Button
          label={busy ? 'Saving…' : 'End session'}
          disabled={busy}
          onPress={() => void endSession()}
          style={styles.actionButton}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: spacing.screenHorizontal,
    paddingTop: spacing.pushedTop,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  topRow: {
    width: '100%',
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  minimize: {
    minWidth: layout.minTouchTarget,
    minHeight: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeCard: {
    width: '100%',
    backgroundColor: colors.accentWash,
    borderColor: colors.onAccentMuted,
  },
  place: {
    marginTop: spacing.sm,
  },
  timer: {
    width: ringSize,
    height: ringSize,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
  timerValue: {
    position: 'absolute',
    alignItems: 'center',
  },
  timerText: {
    ...typeScale.hero,
    fontFamily: fonts.number,
    fontVariant: ['tabular-nums'],
  },
  startedAt: {
    marginTop: -spacing.xs,
  },
  guidance: {
    textAlign: 'center',
    maxWidth: 320,
  },
  actions: {
    flexDirection: 'row',
    width: '100%',
    gap: spacing.sm,
    marginTop: 'auto',
  },
  actionButton: {
    flex: 1,
  },
  error: {
    color: colors.amberText,
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.screenHorizontal,
  },
  emptyButton: {
    marginTop: spacing.lg,
  },
});
