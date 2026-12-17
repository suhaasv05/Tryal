import { router, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ChoiceRow } from '@/components/ChoiceRow';
import { Eyebrow } from '@/components/Eyebrow';
import { ScaleRating } from '@/components/ScaleRating';
import { useAppState } from '@/hooks/useAppState';
import { useTodayDate } from '@/hooks/useTodayDate';
import { offsetDate } from '@/data/seed';
import { healthProvider, type SleepRecord } from '@/services/health';
import { dataStore } from '@/services/store';
import {
  colors,
  layout,
  radii,
  spacing,
  typeScale,
} from '@/theme/tokens';
import type { CheckIn, Compliance, SleepSource } from '@/types/models';

const complianceOptions = [
  { value: 'yes', label: 'Yes' },
  { value: 'partly', label: 'Partly' },
  { value: 'no', label: 'No' },
] as const;

function splitSleepMinutes(minutes: number) {
  return {
    hours: String(Math.floor(minutes / 60)),
    minutes: String(minutes % 60).padStart(2, '0'),
  };
}

function parseManualSleep(hours: string, minutes: string) {
  if (!/^\d+$/.test(hours) || !/^\d+$/.test(minutes)) {
    return null;
  }
  const parsedHours = Number(hours);
  const parsedMinutes = Number(minutes);
  if (
    parsedHours < 0 ||
    parsedHours > 24 ||
    parsedMinutes < 0 ||
    parsedMinutes > 59 ||
    (parsedHours === 24 && parsedMinutes > 0)
  ) {
    return null;
  }
  const total = parsedHours * 60 + parsedMinutes;
  return total > 0 ? total : null;
}

export default function CheckInScreen() {
  const today = useTodayDate();
  if (!today) {
    return null;
  }
  return <CheckInForm today={today} />;
}

function CheckInForm({ today }: { today: string }) {
  const state = useAppState();
  const yesterday = offsetDate(new Date(`${today}T12:00:00`), -1);
  const experiment = state.experiments.find(
    (item) => item.status === 'active',
  );
  const template = state.templates.find(
    (item) => item.id === experiment?.templateId,
  );
  const assignment = experiment?.assignments.find(
    (item) => item.date === today,
  );
  const savedCheckIn = state.checkIns.find(
    (item) =>
      item.experimentId === experiment?.id &&
      item.assignmentIndex === assignment?.index,
  );
  const [compliance, setCompliance] = useState<Compliance | null>(
    savedCheckIn?.compliance ?? null,
  );
  const [ratings, setRatings] = useState<Record<string, number>>(
    savedCheckIn?.ratings ?? {},
  );
  const [note, setNote] = useState(savedCheckIn?.note ?? '');
  const [sleepRecord, setSleepRecord] = useState<SleepRecord | null>(null);
  const [sleepMinutes, setSleepMinutes] = useState<number | null>(
    savedCheckIn?.sleepMinutes ?? null,
  );
  const [sleepSource, setSleepSource] = useState<SleepSource>(
    savedCheckIn?.sleepSource ?? 'manual',
  );
  const initialSleep = savedCheckIn?.sleepMinutes;
  const [sleepHours, setSleepHours] = useState(
    initialSleep === undefined ? '' : splitSleepMinutes(initialSleep).hours,
  );
  const [sleepRemainder, setSleepRemainder] = useState(
    initialSleep === undefined ? '' : splitSleepMinutes(initialSleep).minutes,
  );
  const [editingSleep, setEditingSleep] = useState(
    savedCheckIn?.sleepSource !== 'watch',
  );
  const [saving, setSaving] = useState(false);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void healthProvider
      .getSleep(yesterday)
      .then((record) => {
        if (!active) {
          return;
        }
        setSleepRecord(record);
        if (!savedCheckIn && record) {
          const parts = splitSleepMinutes(record.minutes);
          setSleepMinutes(record.minutes);
          setSleepSource(record.source);
          setSleepHours(parts.hours);
          setSleepRemainder(parts.minutes);
          setEditingSleep(record.source !== 'watch');
        } else if (!record && !savedCheckIn) {
          setEditingSleep(true);
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setHealthError(
            cause instanceof Error
              ? cause.message
              : 'Unable to load sleep data.',
          );
          if (!savedCheckIn) {
            setEditingSleep(true);
          }
        }
      });
    return () => {
      active = false;
    };
  }, [savedCheckIn, yesterday]);

  const manualSleep = parseManualSleep(sleepHours, sleepRemainder);
  const selectedSleep = editingSleep ? manualSleep : sleepMinutes;
  const allRatingsAnswered =
    !!template &&
    template.outcomes.every((outcome) =>
      Number.isInteger(ratings[outcome.key]),
    );
  const canSave =
    !!experiment &&
    !!template &&
    !!assignment &&
    compliance !== null &&
    allRatingsAnswered &&
    selectedSleep !== null;

  async function saveCheckIn() {
    if (!experiment || !template || !assignment || !compliance || !canSave) {
      return;
    }

    const checkIn: CheckIn = {
      experimentId: experiment.id,
      assignmentIndex: assignment.index,
      date: assignment.date,
      compliance,
      ratings,
      sleepMinutes: selectedSleep ?? undefined,
      sleepSource: editingSleep ? 'manual' : sleepSource,
      ...(note.trim() ? { note: note.trim() } : {}),
    };
    setSaving(true);
    setSaveError(null);
    try {
      await dataStore.saveCheckIn(checkIn);
      router.back();
    } catch (cause: unknown) {
      setSaveError(
        cause instanceof Error ? cause.message : 'Unable to save check-in.',
      );
    } finally {
      setSaving(false);
    }
  }

  if (!experiment || !template) {
    return (
      <View style={styles.empty}>
        <Stack.Screen options={{ presentation: 'modal' }} />
        <AppText variant="title">No experiment is running</AppText>
        <Button
          label="Close"
          variant="secondary"
          onPress={() => router.back()}
          style={styles.closeEmpty}
        />
      </View>
    );
  }

  if (!assignment) {
    return (
      <View style={styles.empty}>
        <Stack.Screen options={{ presentation: 'modal' }} />
        <AppText variant="title">No assignment for today</AppText>
        <Button
          label="Close"
          variant="secondary"
          onPress={() => router.back()}
          style={styles.closeEmpty}
        />
      </View>
    );
  }

  const conditionLabel =
  assignment.condition === 'on'
    ? template.onLabel
    : assignment.condition === 'off'
      ? template.offLabel
      : 'Washout day';

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Stack.Screen options={{ presentation: 'modal' }} />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topRow}>
          <View style={styles.heading}>
            <Eyebrow>
              {`DAY ${assignment.index + 1} · ${conditionLabel}`}
            </Eyebrow>
            <AppText variant="display" style={styles.title}>
              Evening check-in
            </AppText>
            <AppText muted>Three taps, about 20 seconds</AppText>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close check-in"
            hitSlop={8}
            onPress={() => router.back()}
            style={styles.closeButton}
          >
            <AppText variant="label">Close</AppText>
          </Pressable>
        </View>

        <Card style={styles.card}>
          <AppText variant="title">{template.complianceQuestion}</AppText>
          <ChoiceRow<Compliance>
            options={[...complianceOptions]}
            value={compliance}
            onChange={setCompliance}
          />
        </Card>

        {template.outcomes.map((outcome) => (
          <Card key={outcome.key} style={styles.card}>
            <AppText variant="title">{outcome.label}</AppText>
            <ScaleRating
              value={ratings[outcome.key] ?? null}
              onChange={(value) =>
                setRatings((previous) => ({
                  ...previous,
                  [outcome.key]: value,
                }))
              }
              lowLabel={outcome.lowLabel ?? 'Low'}
              highLabel={outcome.highLabel ?? 'High'}
            />
          </Card>
        ))}

        <Card style={styles.sleepCard}>
          <View style={styles.sleepHeading}>
            <AppText variant="title" accessibilityLabel="Moon, sleep last night">
              ☾
            </AppText>
            <View style={styles.sleepSummary}>
              <AppText variant="title">
                Sleep last night: {selectedSleep ? splitSleepMinutes(selectedSleep).hours : '—'}
                {selectedSleep
                  ? `h ${String(selectedSleep % 60).padStart(2, '0')}m`
                  : ''}
                {!editingSleep &&
                  (sleepRecord?.source === 'watch' ||
                  sleepSource === 'watch'
                    ? ', synced'
                    : '')}
              </AppText>
              {!editingSleep && (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    if (sleepMinutes !== null) {
                      const parts = splitSleepMinutes(sleepMinutes);
                      setSleepHours(parts.hours);
                      setSleepRemainder(parts.minutes);
                    }
                    setEditingSleep(true);
                  }}
                  style={styles.editLink}
                >
                  <AppText variant="label" style={styles.editText}>
                    Edit
                  </AppText>
                </Pressable>
              )}
            </View>
          </View>
          {editingSleep && (
            <View style={styles.sleepInputs}>
              <NumberInput
                label="Hours"
                value={sleepHours}
                onChangeText={setSleepHours}
                maxLength={2}
              />
              <AppText muted style={styles.sleepSeparator}>
                h
              </AppText>
              <NumberInput
                label="Minutes"
                value={sleepRemainder}
                onChangeText={setSleepRemainder}
                maxLength={2}
              />
              <AppText muted style={styles.sleepSeparator}>
                min
              </AppText>
            </View>
          )}
          {sleepRecord?.source === 'manual' && (
            <AppText variant="label" muted>
              Manually logged
            </AppText>
          )}
          {!sleepRecord && healthError && (
            <AppText variant="label" style={styles.error}>
              {healthError}
            </AppText>
          )}
        </Card>

        <Card style={styles.card}>
          <AppText variant="title">Anything unusual today? (optional)</AppText>
          <TextInput
            accessibilityLabel="Anything unusual today? (optional)"
            value={note}
            onChangeText={setNote}
            multiline
            placeholder="Add a note"
            placeholderTextColor={colors.muted}
            style={styles.noteInput}
            textAlignVertical="top"
          />
        </Card>

        {saveError && (
          <AppText variant="label" style={styles.error}>
            {saveError}
          </AppText>
        )}
        <Button
          label={saving ? 'Saving…' : 'Save check-in'}
          disabled={!canSave || saving}
          onPress={() => void saveCheckIn()}
          style={styles.saveButton}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function NumberInput({
  label,
  value,
  onChangeText,
  maxLength,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  maxLength: number;
}) {
  return (
    <View style={styles.numberField}>
      <AppText variant="label" muted>
        {label}
      </AppText>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={(text) => onChangeText(text.replace(/\D/g, ''))}
        keyboardType="number-pad"
        maxLength={maxLength}
        style={styles.numberInput}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  content: {
    paddingHorizontal: spacing.screenHorizontal,
    paddingTop: spacing.pushedTop,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  heading: {
    flex: 1,
    gap: spacing.xs,
  },
  title: {
    marginTop: spacing.xs,
  },
  closeButton: {
    minWidth: layout.minTouchTarget,
    minHeight: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: layout.minTouchTarget / 2,
  },
  card: {
    gap: spacing.md,
  },
  sleepCard: {
    gap: spacing.md,
  },
  sleepHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  sleepSummary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  editLink: {
    minWidth: layout.minTouchTarget,
    minHeight: layout.minTouchTarget,
    justifyContent: 'center',
    alignItems: 'center',
  },
  editText: {
    color: colors.accentDark,
    textDecorationLine: 'underline',
  },
  sleepInputs: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
  },
  numberField: {
    gap: spacing.xs,
  },
  numberInput: {
    minWidth: 64,
    minHeight: layout.choiceHeight,
    borderWidth: 1,
    borderColor: colors.outline,
    borderRadius: radii.choice,
    backgroundColor: colors.card,
    color: colors.ink,
    paddingHorizontal: spacing.md,
    ...typeScale.body,
    textAlign: 'center',
  },
  sleepSeparator: {
    minHeight: layout.choiceHeight,
    textAlignVertical: 'center',
    paddingBottom: spacing.sm,
  },
  noteInput: {
    minHeight: 88,
    borderWidth: 1,
    borderColor: colors.outline,
    borderRadius: radii.choice,
    backgroundColor: colors.card,
    color: colors.ink,
    padding: spacing.md,
    ...typeScale.body,
  },
  error: {
    color: colors.amberText,
  },
  saveButton: {
    marginTop: spacing.xs,
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.screenHorizontal,
    backgroundColor: colors.paper,
  },
  closeEmpty: {
    marginTop: spacing.lg,
  },
});
