import { router } from 'expo-router';
import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { Chip } from '@/components/Chip';
import { Eyebrow } from '@/components/Eyebrow';
import { useAppState } from '@/hooks/useAppState';
import { useTodayDate } from '@/hooks/useTodayDate';
import { colors, radii, spacing } from '@/theme/tokens';
import type { ExperimentTemplate, Goal } from '@/types/models';

type Filter = 'all' | Goal;

const filters: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'sleep', label: 'Sleep' },
  { value: 'energy', label: 'Energy' },
  { value: 'focus', label: 'Focus' },
];

function daysBetween(date: string, startDate: string) {
  const current = new Date(`${date}T12:00:00`);
  const start = new Date(`${startDate}T12:00:00`);
  return Math.round((current.getTime() - start.getTime()) / 86_400_000);
}

function metaLine(template: ExperimentTemplate) {
  return `${template.goal.toUpperCase()} · ${template.lengthLabel.toUpperCase()} · WATCH ${template.watch.toUpperCase()}`;
}

export default function ExperimentsScreen() {
  const state = useAppState();
  const today = useTodayDate();
  const [filter, setFilter] = useState<Filter>('all');
  const activeExperiment = state.experiments.find(
    (experiment) => experiment.status === 'active',
  );
  const activeTemplate = state.templates.find(
    (template) => template.id === activeExperiment?.templateId,
  );

  if (!today) {
    return null;
  }

  const activeDay = activeExperiment
    ? Math.max(
        1,
        (activeExperiment.assignments.find(
          (assignment) => assignment.date === today,
        )?.index ?? daysBetween(today, activeExperiment.startDate)) + 1,
      )
    : 0;
  const visibleTemplates = state.templates.filter(
    (template) =>
      (filter === 'all' || template.goal === filter) &&
      template.id !== activeExperiment?.templateId,
  );
  const activeMatches =
    !!activeTemplate && (filter === 'all' || activeTemplate.goal === filter);

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Eyebrow>Explore</Eyebrow>
        <AppText variant="display">Experiments</AppText>
        <AppText muted>Test one habit at a time on yourself.</AppText>
      </View>

      <ScrollView
        horizontal
        contentContainerStyle={styles.filters}
        showsHorizontalScrollIndicator={false}
      >
        {filters.map((item) => (
          <Chip
            key={item.value}
            label={item.label}
            selected={filter === item.value}
            onPress={() => setFilter(item.value)}
          />
        ))}
      </ScrollView>

      {activeMatches && activeExperiment && activeTemplate && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Open running experiment, ${activeTemplate.title}`}
          onPress={() => router.navigate('/')}
        >
          <Card style={styles.runningCard}>
            <Eyebrow color={colors.accentDark}>
              {`Running now · Day ${activeDay} of ${activeExperiment.assignments.length}`}
            </Eyebrow>
            <AppText variant="title" style={styles.runningTitle}>
              {activeTemplate.title}
            </AppText>
          </Card>
        </Pressable>
      )}

      <View style={styles.list}>
        {visibleTemplates.map((template) => {
          const current = state.experiments.find(
            (experiment) =>
              experiment.templateId === template.id &&
              experiment.status !== 'finished',
          );
          const hasFinished = state.experiments.some(
            (experiment) =>
              experiment.templateId === template.id &&
              experiment.status === 'finished',
          );

          return (
            <Pressable
              key={template.id}
              accessibilityRole="button"
              accessibilityLabel={`View ${template.title}`}
              onPress={() =>
                router.push({
                  pathname: '/experiments/[id]',
                  params: { id: template.id },
                })
              }
            >
              <Card style={styles.experimentCard}>
                <View style={styles.cardHeading}>
                  <AppText variant="title" style={styles.cardTitle}>
                    {template.title}
                  </AppText>
                  {current?.status === 'queued' ? (
                    <StatusBadge label="Up next" />
                  ) : hasFinished ? (
                    <StatusBadge label="Done" />
                  ) : null}
                </View>
                <AppText muted>{template.description}</AppText>
                <AppText variant="eyebrow" muted style={styles.meta}>
                  {metaLine(template)}
                </AppText>
                <AppText variant="title" muted style={styles.chevron}>
                  ›
                </AppText>
              </Card>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}

function StatusBadge({ label }: { label: string }) {
  return (
    <View style={styles.statusBadge}>
      <AppText variant="label" style={styles.statusText}>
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
    gap: spacing.lg,
  },
  header: {
    gap: spacing.xs,
  },
  filters: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  runningCard: {
    backgroundColor: colors.accentWash,
    borderColor: colors.onAccentMuted,
  },
  runningTitle: {
    marginTop: spacing.sm,
  },
  list: {
    gap: spacing.md,
  },
  experimentCard: {
    gap: spacing.sm,
    paddingRight: spacing.xl,
  },
  cardHeading: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  cardTitle: {
    flex: 1,
  },
  meta: {
    marginTop: spacing.xs,
  },
  chevron: {
    position: 'absolute',
    right: spacing.card,
    top: spacing.card,
  },
  statusBadge: {
    borderRadius: radii.chip,
    backgroundColor: colors.accentTint,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  statusText: {
    color: colors.accentDark,
  },
});
