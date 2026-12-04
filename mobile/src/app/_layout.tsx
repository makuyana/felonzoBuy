import {
  InstrumentSans_400Regular,
  InstrumentSans_500Medium,
} from '@expo-google-fonts/instrument-sans';
import { Newsreader_500Medium } from '@expo-google-fonts/newsreader';
import { DefaultTheme, ThemeProvider } from 'expo-router';
import { Stack } from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';

import { AuthProvider } from '@/auth/auth-context';
import { hasSeenOnboarding, markOnboardingSeen, Onboarding } from '@/components/onboarding';
import { color } from '@/constants/brand';

SplashScreen.preventAutoHideAsync();

const navigationTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: color.accent,
    background: color.bg,
    card: color.card,
    text: color.ink,
    border: color.hairline,
    notification: color.accent,
  },
};

export default function RootLayout() {
  const [loaded, error] = useFonts({
    InstrumentSans_400Regular,
    InstrumentSans_500Medium,
    Newsreader_500Medium,
  });
  const [seen, setSeen] = useState<boolean | null>(null);

  useEffect(() => {
    hasSeenOnboarding().then(setSeen).catch(() => setSeen(true));
  }, []);

  useEffect(() => {
    if ((loaded || error) && seen !== null) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [loaded, error, seen]);

  if ((!loaded && !error) || seen === null) return null;

  const finish = () => {
    setSeen(true);
    markOnboardingSeen().catch(() => {});
  };

  return (
    <AuthProvider>
      <ThemeProvider value={navigationTheme}>
        <StatusBar style="dark" />
        {seen ? (
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: color.bg },
            }}
          />
        ) : (
          <Onboarding onDone={finish} />
        )}
      </ThemeProvider>
    </AuthProvider>
  );
}
