import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { AppText } from '@/components/AppText';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { DotStrip } from '@/components/DotStrip';
import { Eyebrow } from '@/components/Eyebrow';
import { RangeBar } from '@/components/RangeBar';
import { useAppState } from '@/hooks/useAppState';
import {
  explainer,
  safeFallbackSummary,
  verifyExplanation,
} from '@/services/ai';
import { calculateExperimentResult } from '@/services/results';
import {
  formatResultDirection,
  formatSignedValue,
  getResultDisplayValues,
} from '@/services/resultPresentation';
import { dataStore } from '@/services/store';
import { colors, layout, spacing } from '@/theme/tokens';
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

function outcomeForAssignment(
  experimentId: string,
  assignmentIndex: number,
  primaryOutcome: string,
  checkIns: ReturnType<typeof useAppState>['checkIns'],
  studySessions: ReturnType<typeof useAppState>['studySessions'],
) {
  const checkIn = checkIns.find(
    (item) =>
      item.experimentId === experimentId &&
      item.assignmentIndex === assignmentIndex,
  );
  const session = studySessions.find(
    (item) =>
      item.experimentId === experimentId &&
      item.assignmentIndex === assignmentIndex,
  );
  const value =
    primaryOutcome === 'sleepMinutes'
      ? checkIn?.sleepMinutes
      : primaryOutcome === 'focus'
        ? session?.focus ?? checkIn?.ratings.focus
        : checkIn?.ratings[primaryOutcome];
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

export default function ResultDetailsScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const state = useAppState();
  const calculated = useMemo(
    () => (id ? calculateExperimentResult(state, id) : null),
    [id, state],
  );
  const [summaryState, setSummaryState] = useState<{
    key: string;
    text: string;
  } | null>(null);
  const [summaryFailure, setSummaryFailure] = useState<{
    key: string;
    message: string;
  } | null>(null);
  const [savingDecision, setSavingDecision] = useState(false);
  const [decisionMessage, setDecisionMessage] = useState<string | null>(null);
  const summaryKey = calculated
    ? [
        calculated.experiment.id,
        calculated.result.effect,
        calculated.result.ciLow,
        calculated.result.ciHigh,
        calculated.result.label,
      ].join(':')
    : '';

  useEffect(() => {
    if (!calculated) {
      return;
    }
    let active = true;
    void explainer
      .summarize(calculated.result, calculated.template)
      .then((explanation) => {
        if (active) {
          const safeExplanation = verifyExplanation(
            explanation,
            calculated.result,
          )
            ? explanation
            : safeFallbackSummary(calculated.result, calculated.template);
          setSummaryState({ key: summaryKey, text: safeExplanation.text });
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setSummaryFailure({
            key: summaryKey,
            message:
              cause instanceof Error
                ? cause.message
                : 'Unable to summarize this result.',
          });
        }
      });
    return () => {
      active = false;
    };
  }, [calculated, summaryKey]);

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

  const { experiment, template, result } = calculated;
  const hasEvidence = result.label === 'strong' || result.label === 'some';
  const display = getResultDisplayValues(result, template);
  const effectValue = `${formatSignedValue(display.effect, display.digits)}${display.unit === 'min' ? ' min' : display.unit === '%' ? '%' : ' points'}`;
  const unit = pluralUnit(template.unit);
  const assignments = experiment.assignments.filter(
    (item) => !item.excluded && item.condition !== 'washout',
  );
  const onPoints = assignments
    .filter((item) => item.condition === 'on')
    .map((item) => ({
      value: outcomeForAssignment(
        experiment.id,
        item.index,
        template.primaryOutcome,
        state.checkIns,
        state.studySessions,
      ),
      condition: item.condition,
    }));
  const offPoints = assignments
    .filter((item) => item.condition === 'off')
    .map((item) => ({
      value: outcomeForAssignment(
        experiment.id,
        item.index,
        template.primaryOutcome,
        state.checkIns,
        state.studySessions,
      ),
      condition: item.condition,
    }));
  const allValues = [...onPoints, ...offPoints]
    .map((point) => point.value)
    .filter((value): value is number => value !== null);
  const minimum = allValues.length ? Math.min(...allValues) : 0;
  const maximum = allValues.length ? Math.max(...allValues) : 0;
  const axisPadding = minimum === maximum ? 1 : (maximum - minimum) * 0.1;
  const axisLow = Math.floor(minimum - axisPadding);
  const axisHigh = Math.ceil(maximum + axisPadding);
  const decision = state.decisions[experiment.id];

  async function saveDecision(next: 'run_more' | 'keep_habit') {
    if (savingDecision) {
      return;
    }
    setSavingDecision(true);
    setDecisionMessage(null);
    try {
      await dataStore.replaceState({
        ...state,
        decisions: {
          ...state.decisions,
          [experiment.id]: next,
        },
      });
      if (next === 'keep_habit') {
        router.navigate('/results');
      } else {
        setDecisionMessage(
          `Saved. We’ll plan 7 more ${unit} when you’re ready.`,
        );
      }
    } catch (cause: unknown) {
      setDecisionMessage(
        cause instanceof Error
          ? cause.message
          : 'Unable to save your choice.',
      );
    } finally {
      setSavingDecision(false);
    }
  }

  const outcomeLabel =
    result.label === 'inconclusive'
      ? 'Not enough data yet'
      : result.label === 'no_effect'
        ? 'No meaningful benefit found'
        : effectValue;
  const resultExplanation =
    result.label === 'inconclusive'
      ? 'There is not enough evidence yet to tell whether the habit helped.'
      : result.label === 'no_effect'
        ? 'The result suggests this habit probably did not make a meaningful difference for you.'
        : `${Math.round(result.probMeaningful * 100)}% chance of a meaningful improvement. Likely range: ${formatSignedValue(display.ciLow, display.digits)} to ${formatSignedValue(display.ciHigh, display.digits)}${display.unit === 'min' ? ' min' : display.unit === 'points' ? ' points' : '%'}${display.unit === '%' ? ` relative to the ${template.offLabel.toLowerCase()}s' average` : ''}.`;

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to Results"
          onPress={() => router.back()}
          style={styles.back}
        >
          <AppText variant="title">‹</AppText>
        </Pressable>
        <Eyebrow>{`Finished · ${experiment.assignments.length} ${unit}`}</Eyebrow>
        <AppText variant="display">{template.title}</AppText>
      </View>

      <Card style={styles.resultCard}>
        <Badge label={result.label} />
        <AppText variant="hero" style={styles.hero}>
          {outcomeLabel}
        </AppText>
        {hasEvidence && (
          <AppText variant="title" muted>
            {formatResultDirection(result, template)}
          </AppText>
        )}
        <RangeBar
          effect={display.effect}
          ciLow={display.ciLow}
          ciHigh={display.ciHigh}
          minEffect={display.minEffect}
          unit={display.unit}
        />
        <AppText>{resultExplanation}</AppText>
      </Card>

      <Card style={styles.outcomesCard}>
        <AppText variant="title">
          {template.primaryOutcome === 'sleepMinutes'
            ? 'Sleep per night'
            : `${template.primaryOutcome} by condition`}
        </AppText>
        {result.nOn > 0 && result.nOff > 0 ? (
          <>
            <DotStrip
              label={template.onLabel}
              points={onPoints}
              average={result.meanOn}
              unit={template.primaryOutcome === 'sleepMinutes' ? ' min' : ' / 5'}
            />
            <DotStrip
              label={template.offLabel}
              points={offPoints}
              average={result.meanOff}
              unit={template.primaryOutcome === 'sleepMinutes' ? ' min' : ' / 5'}
            />
            <View
              accessibilityLabel="Shared outcome scale"
              style={styles.axis}
            >
              <View style={styles.axisLine}>
                <View style={styles.axisTick} />
              </View>
              <View style={styles.axisLabels}>
                <AppText variant="label" muted>
                  {axisLow}
                </AppText>
                <AppText variant="label" muted>
                  {Math.round((axisLow + axisHigh) / 2)}
                </AppText>
                <AppText variant="label" muted>
                  {axisHigh}
                  {template.primaryOutcome === 'sleepMinutes' ? ' min' : ''}
                </AppText>
              </View>
            </View>
          </>
        ) : (
          <AppText muted>
            Not enough recorded outcomes to compare both conditions.
          </AppText>
        )}
        <AppText variant="label" muted>
          {`You followed the assigned ${template.onLabel.toLowerCase()} on ${result.followed} of ${result.assignedOn} assigned ${unit}.`}
        </AppText>
      </Card>

      <Card style={styles.meaningCard}>
        <Eyebrow color={colors.accentDark}>What this means</Eyebrow>
        {summaryFailure?.key === summaryKey ? (
          <AppText style={styles.error}>{summaryFailure.message}</AppText>
        ) : (
          <AppText>
            {summaryState?.key === summaryKey
              ? summaryState.text
              : 'Putting your result into plain language…'}
          </AppText>
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Ask a question about this result"
          onPress={() =>
            router.push({
              pathname: '/results/[id]/ask',
              params: { id: experiment.id },
            })
          }
          style={styles.askLink}
        >
          <AppText variant="button" style={styles.askText}>
            Ask a question ›
          </AppText>
        </Pressable>
      </Card>

      <View style={styles.actions}>
        <Button
          label={
            savingDecision
              ? 'Saving…'
              : `Run 7 more ${unit}`
          }
          variant="secondary"
          disabled={savingDecision}
          onPress={() => void saveDecision('run_more')}
          style={styles.actionButton}
        />
        <Button
          label={savingDecision ? 'Saving…' : 'Keep the habit'}
          disabled={savingDecision}
          onPress={() => void saveDecision('keep_habit')}
          style={styles.actionButton}
        />
      </View>
      {decision && (
        <AppText variant="label" muted>
          {decision === 'keep_habit'
            ? 'You chose to keep this habit.'
            : 'You chose to collect more data.'}
        </AppText>
      )}
      {decisionMessage && (
        <AppText variant="label" style={styles.error}>
          {decisionMessage}
        </AppText>
      )}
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
  },
  back: {
    minWidth: layout.minTouchTarget,
    minHeight: layout.minTouchTarget,
    justifyContent: 'center',
  },
  resultCard: {
    gap: spacing.md,
  },
  hero: {
    lineHeight: 52,
  },
  outcomesCard: {
    gap: spacing.md,
  },
  axis: {
    gap: spacing.xs,
    marginTop: -spacing.xs,
  },
  axisLine: {
    height: 1,
    backgroundColor: colors.line,
    justifyContent: 'center',
    alignItems: 'center',
  },
  axisTick: {
    width: 1,
    height: spacing.sm,
    backgroundColor: colors.muted,
  },
  axisLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  meaningCard: {
    gap: spacing.md,
    backgroundColor: colors.accentWash,
    borderColor: colors.onAccentMuted,
  },
  askLink: {
    minHeight: layout.minTouchTarget,
    justifyContent: 'center',
  },
  askText: {
    color: colors.accentDark,
  },
  actions: {
    gap: spacing.sm,
  },
  actionButton: {
    width: '100%',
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
