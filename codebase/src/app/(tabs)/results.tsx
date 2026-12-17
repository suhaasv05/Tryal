import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Badge } from '@/components/Badge';
import { Card } from '@/components/Card';
import { Eyebrow } from '@/components/Eyebrow';
import { ProgressBar } from '@/components/ProgressBar';
import { useAppState } from '@/hooks/useAppState';
import { useTodayDate } from '@/hooks/useTodayDate';
import { formatResultListEffect } from '@/services/resultPresentation';
import { calculateExperimentResult } from '@/services/results';
import { colors, spacing } from '@/theme/tokens';
import type { ExperimentTemplate } from '@/types/models';

function pluralUnit(unit: ExperimentTemplate['unit']) {
  switch (unit) {
    case 'day':
      return 'days';
    case 'night':
      return 'nights';
    case 'session':
      return 'sessions';
    case 'week':
      return 'weeks';
  }
}

export default function ResultsScreen() {
  const state = useAppState();
  const today = useTodayDate();
  const active = state.experiments.find((item) => item.status === 'active');
  const activeTemplate = state.templates.find(
    (item) => item.id === active?.templateId,
  );

  if (!today) {
    return null;
  }

  const todayIndex =
    active?.assignments.find((item) => item.date === today)?.index ??
    active?.assignments.filter((item) => item.date < today).length ??
    0;
  const dayNumber = active ? Math.min(active.assignments.length, todayIndex + 1) : 0;
  const remaining = activeTemplate
    ? Math.max(0, activeTemplate.minUnits - dayNumber)
    : 0;
  const finishedResults = state.experiments
    .filter((item) => item.status === 'finished')
    .map((item) => calculateExperimentResult(state, item.id))
    .filter((item) => item !== null);

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <AppText variant="display">Results</AppText>
        <AppText muted>What you’ve learned about yourself so far.</AppText>
      </View>

      {active && activeTemplate && (
        <Card style={styles.progressCard}>
          <Eyebrow color={colors.accentDark}>In progress</Eyebrow>
          <View style={styles.progressHeading}>
            <AppText variant="title" style={styles.experimentTitle}>
              {activeTemplate.title}
            </AppText>
            <AppText variant="number">
              {dayNumber}/{active.assignments.length}
            </AppText>
          </View>
          <ProgressBar progress={dayNumber / active.assignments.length} />
          <AppText variant="label" muted>
            {remaining === 0
              ? 'Your first result is ready when the data is clear.'
              : `First result in about ${remaining} days, if the data is clear by then.`}
          </AppText>
        </Card>
      )}

      <View style={styles.sectionHeading}>
        <AppText variant="title">Finished</AppText>
        <AppText variant="label" muted>
          {finishedResults.length} experiments
        </AppText>
      </View>
      <View style={styles.list}>
        {finishedResults.map(({ experiment, template, result }) => (
          <Pressable
            key={experiment.id}
            accessibilityRole="button"
            accessibilityLabel={`View result for ${template.title}`}
            onPress={() =>
              router.push({
                pathname: '/results/[id]',
                params: { id: experiment.id },
              })
            }
          >
            <Card style={styles.resultCard}>
              <View style={styles.cardHeading}>
                <AppText variant="title" style={styles.experimentTitle}>
                  {template.title}
                </AppText>
                <AppText variant="title" muted>
                  ›
                </AppText>
              </View>
              <Badge label={result.label} />
              <AppText variant="number">
                {formatResultListEffect(result, template)}
              </AppText>
              <AppText variant="eyebrow" muted>
                {new Date(`${experiment.startDate}T12:00:00`)
                  .toLocaleDateString('en-US', { month: 'short' })
                  .toUpperCase()}{' '}
                · {experiment.assignments.length}{' '}
                {pluralUnit(template.unit).toUpperCase()}
              </AppText>
            </Card>
          </Pressable>
        ))}
        {finishedResults.length === 0 && (
          <Card>
            <AppText variant="title">No finished experiments yet</AppText>
            <AppText muted>
              Your results will appear here when an experiment is complete.
            </AppText>
          </Card>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.screenHorizontal,
    paddingTop: spacing.tabTop,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },
  header: {
    gap: spacing.xs,
  },
  progressCard: {
    gap: spacing.md,
    backgroundColor: colors.accentWash,
    borderColor: colors.onAccentMuted,
  },
  progressHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  experimentTitle: {
    flex: 1,
  },
  sectionHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  list: {
    gap: spacing.md,
  },
  resultCard: {
    gap: spacing.md,
  },
  cardHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
});
