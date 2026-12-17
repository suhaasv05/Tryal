import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Eyebrow } from '@/components/Eyebrow';
import { useAppState } from '@/hooks/useAppState';
import { useTodayDate } from '@/hooks/useTodayDate';
import { createSchedule } from '@/services/scheduler';
import { dataStore } from '@/services/store';
import { colors, layout, spacing } from '@/theme/tokens';
import type { Experiment } from '@/types/models';

function randomSeed() {
  return Math.floor(Math.random() * 0x1_0000_0000);
}

function newExperimentId(templateId: string) {
  return `experiment-${templateId}-${Date.now()}`;
}

function remainingDays(today: string, experiment: Experiment) {
  const currentAssignment = experiment.assignments.find(
    (assignment) => assignment.date === today,
  );
  const dayIndex =
    currentAssignment?.index ??
    Math.round(
      (new Date(`${today}T12:00:00`).getTime() -
        new Date(`${experiment.startDate}T12:00:00`).getTime()) /
        86_400_000,
    );
  return Math.max(0, experiment.assignments.length - dayIndex - 1);
}

export default function ExperimentDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const templateId = Array.isArray(id) ? id[0] : id;
  const state = useAppState();
  const today = useTodayDate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const template = state.templates.find((item) => item.id === templateId);
  const active = state.experiments.find(
    (experiment) => experiment.status === 'active',
  );
  const queued = state.experiments.find(
    (experiment) =>
      experiment.templateId === templateId && experiment.status === 'queued',
  );
  const activeTemplate = state.templates.find(
    (item) => item.id === active?.templateId,
  );

  if (!today) {
    return null;
  }

  if (!template) {
    return (
      <View style={styles.empty}>
        <AppText variant="title">Experiment not found</AppText>
        <Button
          label="Go back"
          variant="secondary"
          onPress={() => router.back()}
          style={styles.backButton}
        />
      </View>
    );
  }

  const selectedTemplate = template;
  const remaining = active ? remainingDays(today, active) : 0;
  const sameExperimentIsActive = active?.templateId === selectedTemplate.id;

  async function handleStart() {
    if (!today || busy || sameExperimentIsActive || (active && queued)) {
      return;
    }

    setBusy(true);
    setError(null);
    try {
      if (active) {
        const queuedExperiment: Experiment = {
          id: newExperimentId(selectedTemplate.id),
          templateId: selectedTemplate.id,
          status: 'queued',
          startDate: today,
          seed: randomSeed(),
          assignments: [],
        };
        await dataStore.replaceState({
          ...state,
          experiments: [...state.experiments, queuedExperiment],
        });
        router.back();
      } else {
        const seed = randomSeed();
        const assignments = createSchedule(
          selectedTemplate,
          seed,
          today,
          selectedTemplate.maxUnits,
        );
        const startedExperiment: Experiment = {
          ...(queued ?? {
            id: newExperimentId(selectedTemplate.id),
            templateId: selectedTemplate.id,
            status: 'active',
            startDate: today,
            seed,
            assignments,
          }),
          status: 'active',
          startDate: today,
          seed,
          assignments,
        };
        const experiments = queued
          ? state.experiments.map((experiment) =>
              experiment.id === queued.id ? startedExperiment : experiment,
            )
          : [...state.experiments, startedExperiment];
        await dataStore.replaceState({
          ...state,
          experiments,
        });
        router.navigate('/');
      }
    } catch (cause: unknown) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Unable to update this experiment.',
      );
    } finally {
      setBusy(false);
    }
  }

  const buttonLabel = sameExperimentIsActive
    ? 'Running now'
    : active && queued
      ? 'Already up next'
      : active
        ? 'Start it next'
        : 'Start experiment';

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Go back"
        onPress={() => router.back()}
        style={styles.backLink}
      >
        <AppText variant="label" style={styles.backText}>
          ‹ Back
        </AppText>
      </Pressable>

      <View style={styles.header}>
        <Eyebrow>{`${selectedTemplate.goal} experiment`}</Eyebrow>
        <AppText variant="display">{selectedTemplate.title}</AppText>
        <AppText muted>{selectedTemplate.question}</AppText>
      </View>

      <View style={styles.factRows}>
        <View style={styles.factRow}>
          <Fact label="Length" value={selectedTemplate.lengthLabel} />
          <Fact label="Daily effort" value={selectedTemplate.dailyEffort} />
        </View>
        <View style={styles.factRow}>
          <Fact label="We measure" value={selectedTemplate.measures} />
          <Fact label="Watch" value={selectedTemplate.watch} />
        </View>
      </View>

      <Card style={styles.howCard}>
        <AppText variant="title">How it works</AppText>
        {selectedTemplate.steps.map((step, index) => (
          <View key={step} style={styles.step}>
            <AppText variant="number" style={styles.stepNumber}>
              {index + 1}
            </AppText>
            <AppText style={styles.stepText}>{step}</AppText>
          </View>
        ))}
      </Card>

      {active && activeTemplate && (
        <Card style={styles.infoCard}>
          <AppText>
            {`You can run one experiment at a time. This one can start when your ${activeTemplate.title} experiment ends in about ${remaining} ${remaining === 1 ? 'day' : 'days'}.`}
          </AppText>
        </Card>
      )}

      {error && (
        <AppText variant="label" style={styles.error}>
          {error}
        </AppText>
      )}
      {selectedTemplate.id === 'library-dorm' && (
        <Button
          label="Try a demo study session"
          variant="secondary"
          onPress={() =>
            router.push({
              pathname: '/study',
              params: {
                experimentId: 'experiment-library-finished',
                assignmentIndex: '3',
              },
            })
          }
        />
      )}
      <Button
        label={busy ? 'Saving…' : buttonLabel}
        disabled={busy || !!sameExperimentIsActive || (!!active && !!queued)}
        onPress={() => void handleStart()}
        style={styles.primaryButton}
      />
    </ScrollView>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <Card style={styles.fact}>
      <AppText variant="label" muted>
        {label}
      </AppText>
      <AppText variant="title">{value}</AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.screenHorizontal,
    paddingTop: spacing.pushedTop,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },
  backLink: {
    minHeight: layout.minTouchTarget,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  backText: {
    color: colors.accentDark,
  },
  header: {
    gap: spacing.sm,
  },
  factRows: {
    gap: spacing.sm,
  },
  factRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  fact: {
    flex: 1,
    minHeight: 88,
    gap: spacing.sm,
  },
  howCard: {
    gap: spacing.md,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  stepNumber: {
    color: colors.accentDark,
  },
  stepText: {
    flex: 1,
  },
  infoCard: {
    backgroundColor: colors.accentWash,
    borderColor: colors.onAccentMuted,
  },
  error: {
    color: colors.amberText,
  },
  primaryButton: {
    marginTop: spacing.xs,
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.screenHorizontal,
  },
  backButton: {
    marginTop: spacing.lg,
  },
});
