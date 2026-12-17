import {
  Fraunces_600SemiBold,
} from '@expo-google-fonts/fraunces';
import { IBMPlexMono_500Medium } from '@expo-google-fonts/ibm-plex-mono';
import { Inter_400Regular, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '@/components/AppText';
import { dataStore } from '@/services/store';
import { colors } from '@/theme/tokens';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    Fraunces_600SemiBold,
    Inter_400Regular,
    Inter_600SemiBold,
    IBMPlexMono_500Medium,
  });
  const [startupError, setStartupError] = useState<string | null>(null);
  const [storageLoaded, setStorageLoaded] = useState(false);

  useEffect(() => {
    if (error) {
      throw error;
    }
    if (loaded && (storageLoaded || startupError)) {
      void SplashScreen.hideAsync();
    }
  }, [error, loaded, startupError, storageLoaded]);

  useEffect(() => {
    let active = true;
    void dataStore
      .hydrate()
      .then(() => {
        if (active) {
          setStorageLoaded(true);
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setStartupError(
            cause instanceof Error ? cause.message : 'Unable to load demo data.',
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  if (!loaded) {
    return null;
  }

  if (startupError) {
    return (
      <SafeAreaProvider>
        <SafeAreaView
          edges={['top', 'bottom']}
          style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: colors.paper }}
        >
          <AppText variant="title">Could not load your demo data</AppText>
          <AppText muted>{startupError}</AppText>
        </SafeAreaView>
      </SafeAreaProvider>
    );
  }

  if (!storageLoaded) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView
        edges={['top', 'bottom']}
        style={{ flex: 1, backgroundColor: colors.paper }}
      >
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.paper },
          }}
        >
          <Stack.Screen name="(tabs)" />
          <Stack.Screen
            name="checkin"
            options={{ presentation: 'modal' }}
          />
          <Stack.Screen
            name="study"
            options={{ presentation: 'modal' }}
          />
          <Stack.Screen
            name="study/end"
            options={{ presentation: 'modal' }}
          />
        </Stack>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
