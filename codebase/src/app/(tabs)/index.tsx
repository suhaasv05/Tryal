import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { DayGrid } from '@/components/DayGrid';
import { Eyebrow } from '@/components/Eyebrow';
import { ResetDemoControl } from '@/components/ResetDemoControl';
import { useAppState } from '@/hooks/useAppState';
import { useTodayDate } from '@/hooks/useTodayDate';
import { healthProvider, type SleepRecord } from '@/services/health';
import { offsetDate } from '@/data/seed';
import { colors, spacing } from '@/theme/tokens';
import type { Goal } from '@/types/models';

function goalDescription(goal: Goal) {
  switch (goal) {
    case 'sleep':
      return 'Testing whether it improves your sleep';
    case 'energy':
      return 'Testing whether it improves your energy';
    case 'focus':
      return 'Testing whether it improves your focus';
  }
}

function formatSleep(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return `${hours}h ${String(remainingMinutes).padStart(2, '0')}m`;
}

function differenceInDays(date: string, startDate: string) {
  const current = new Date(`${date}T12:00:00`);
  const start = new Date(`${startDate}T12:00:00`);
  return Math.round((current.getTime() - start.getTime()) / 86_400_000);
}

export default function TodayScreen() {
  const state = useAppState();
  const today = useTodayDate();
  const yesterday = today
    ? offsetDate(new Date(`${today}T12:00:00`), -1)
    : null;
  const [lastSleep, setLastSleep] = useState<SleepRecord | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const activeExperiment = state.experiments.find(
    (experiment) => experiment.status === 'active',
  );
  const template = state.templates.find(
    (item) => item.id === activeExperiment?.templateId,
  );

  useEffect(() => {
    if (!yesterday) {
      return;
    }
    let active = true;
    void healthProvider
      .getSleep(yesterday)
      .then((record) => {
        if (active) {
          setLastSleep(record);
          setHealthError(null);
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setHealthError(
            cause instanceof Error
              ? cause.message
              : 'Unable to load sleep data.',
          );
        }
      });
    return () => {
      active = false;
    };
  }, [state.checkIns, yesterday]);

  const todayAssignment = activeExperiment?.assignments.find(
    (assignment) => assignment.date === today,
  );
  const checkIn = state.checkIns.find(
    (item) =>
      item.experimentId === activeExperiment?.id &&
      item.assignmentIndex === todayAssignment?.index,
  );
  const loggedIndices = new Set(
    state.checkIns
      .filter((item) => item.experimentId === activeExperiment?.id)
      .map((item) => item.assignmentIndex),
  );

  if (!activeExperiment || !template) {
    return (
      <View style={styles.empty}>
        <Eyebrow>Today</Eyebrow>
        <ResetDemoControl
          title="No experiment running"
          style={styles.emptyTitle}
        />
        <AppText muted>
          Choose a small question to explore at your own pace.
        </AppText>
        <Button
          label="Explore experiments"
          onPress={() => router.navigate('/experiments')}
          style={styles.emptyButton}
        />
      </View>
    );
  }
  if (!today) {
    return null;
  }

  const todayDate = new Date(`${today}T12:00:00`);
  const dayNumber = Math.max(
    1,
    differenceInDays(today, activeExperiment.startDate) + 1,
  );
  const dayGrid = activeExperiment.assignments.map((assignment) => ({
    index: assignment.index,
    condition: assignment.condition,
    status:
      assignment.date === today
        ? ('today' as const)
        : assignment.date < today
          ? ('past' as const)
          : ('future' as const),
    logged: loggedIndices.has(assignment.index),
  }));
  const assignedToDate = activeExperiment.assignments.filter(
    (assignment) =>
      assignment.date <= today &&
      !assignment.excluded &&
      assignment.condition !== 'washout',
  );
  const followed = assignedToDate.filter((assignment) =>
    state.checkIns.some(
      (item) =>
        item.experimentId === activeExperiment.id &&
        item.assignmentIndex === assignment.index &&
        item.compliance === 'yes',
    ),
  ).length;
  const conditionLabel =
    todayAssignment?.condition === 'on'
      ? template.onLabel
      : todayAssignment?.condition === 'off'
        ? template.offLabel
        : 'Rest day';
  const instruction =
    todayAssignment?.condition === 'on'
      ? template.onText
      : todayAssignment?.condition === 'off'
        ? template.offText
        : 'No activity is assigned today. Pick up again tomorrow.';
  const loggedCount = loggedIndices.size;

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Eyebrow>{`${todayDate.toLocaleDateString('en-US', {
          weekday: 'long',
        })} · DAY ${dayNumber} OF ${activeExperiment.assignments.length}`}</Eyebrow>
        <ResetDemoControl title={template.title} style={styles.title} />
        <AppText muted>{goalDescription(template.goal)}</AppText>
      </View>

      <Card style={styles.conditionCard}>
        <Eyebrow color={colors.accentDark}>Today’s condition</Eyebrow>
        <AppText variant="title" style={styles.conditionTitle}>
          {instruction}
        </AppText>
        <AppText variant="label" muted>
          {conditionLabel} · Evening check-in at 9:30pm
        </AppText>
      </Card>

      <Card>
        <View style={styles.scheduleHeading}>
          <AppText variant="title">Your schedule</AppText>
          <AppText variant="label" muted>
            {loggedCount} of {activeExperiment.assignments.length} days logged
          </AppText>
        </View>
        <DayGrid cells={dayGrid} />
        <View style={styles.legend}>
          <LegendItem color={colors.accent} label="On" />
          <LegendItem color={colors.offDone} label="Off" />
          <LegendItem color={colors.paper} outlined label="Today" />
        </View>
      </Card>

      <View style={styles.statsRow}>
        <Card style={styles.statCard}>
          <AppText variant="label" muted>
            Last night’s sleep
          </AppText>
          <AppText variant="number" style={styles.statValue}>
            {lastSleep ? formatSleep(lastSleep.minutes) : '—'}
          </AppText>
          <AppText variant="label" muted>
            {healthError
              ? healthError
              : lastSleep
                ? `From your ${lastSleep.source === 'watch' ? 'watch' : 'manual log'}`
                : 'No sleep logged yet'}
          </AppText>
        </Card>
        <Card style={styles.statCard}>
          <AppText variant="label" muted>
            Followed so far
          </AppText>
          <AppText variant="number" style={styles.statValue}>
            {followed} / {assignedToDate.length}
          </AppText>
          <AppText variant="label" muted>
            assigned to date
          </AppText>
        </Card>
      </View>

      <Button
        label={
          checkIn
            ? "Edit today's check-in"
            : 'Evening check-in · 9:30pm'
        }
        onPress={() => router.push('/checkin')}
        style={styles.checkInButton}
      />
    </ScrollView>
  );
}

function LegendItem({
  color,
  label,
  outlined = false,
}: {
  color: string;
  label: string;
  outlined?: boolean;
}) {
  return (
    <View style={styles.legendItem}>
      <View
        style={[
          styles.legendDot,
          { backgroundColor: color },
          outlined && styles.legendOutline,
        ]}
      />
      <AppText variant="label" muted>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.screenHorizontal,
    paddingTop: spacing.tabTop,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  header: {
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  title: {
    marginTop: spacing.xs,
  },
  conditionCard: {
    backgroundColor: colors.accentWash,
    borderColor: colors.onAccentMuted,
  },
  conditionTitle: {
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  scheduleHeading: {
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  legend: {
    flexDirection: 'row',
    gap: spacing.lg,
    marginTop: spacing.md,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  legendOutline: {
    borderColor: colors.ink,
    borderWidth: 2,
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  statCard: {
    flex: 1,
    gap: spacing.xs,
    minHeight: 116,
  },
  statValue: {
    marginVertical: spacing.xs,
  },
  checkInButton: {
    marginTop: spacing.xs,
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.screenHorizontal,
    backgroundColor: colors.paper,
  },
  emptyTitle: {
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  emptyButton: {
    marginTop: spacing.lg,
  },
});
