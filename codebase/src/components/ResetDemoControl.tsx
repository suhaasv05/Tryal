import { router } from 'expo-router';
import { useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  View,
  type TextStyle,
} from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { dataStore } from '@/services/store';
import { colors, layout, spacing } from '@/theme/tokens';

type Props = {
  title: string;
  style?: TextStyle;
};

export function ResetDemoControl({ title, style }: Props) {
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function resetDemo() {
    if (busy) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await dataStore.reset();
      setVisible(false);
      router.navigate('/');
    } catch (cause: unknown) {
      setError(
        cause instanceof Error ? cause.message : 'Unable to reset demo data.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Reset demo data"
        accessibilityHint="Long press to reset the demo"
        onLongPress={() => {
          setError(null);
          setVisible(true);
        }}
        delayLongPress={500}
        style={styles.titleTarget}
      >
        <AppText variant="display" style={style}>
          {title}
        </AppText>
      </Pressable>
      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={() => setVisible(false)}
      >
        <View style={styles.backdrop}>
          <View style={styles.scrim} />
          <Card accessibilityViewIsModal style={styles.dialog}>
            <AppText variant="title">Reset demo data?</AppText>
            <AppText muted>
              This restores the original experiments and removes your changes.
            </AppText>
            {error && (
              <AppText variant="label" style={styles.error}>
                {error}
              </AppText>
            )}
            <View style={styles.actions}>
              <Button
                label="Cancel"
                variant="secondary"
                disabled={busy}
                onPress={() => setVisible(false)}
                style={styles.action}
              />
              <Button
                label={busy ? 'Resetting…' : 'Reset demo'}
                disabled={busy}
                onPress={() => void resetDemo()}
                style={styles.action}
              />
            </View>
          </Card>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  titleTarget: {
    minHeight: layout.minTouchTarget,
    justifyContent: 'center',
  },
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.screenHorizontal,
  },
  scrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.ink,
    opacity: 0.45,
  },
  dialog: {
    gap: spacing.md,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  action: {
    flex: 1,
    minHeight: layout.buttonHeight,
  },
  error: {
    color: colors.amberText,
  },
});
