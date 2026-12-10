import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';

import { AniFlixColors } from '@/constants/theme';
import { AniFlixProvider } from '@/context/AniFlixContext';

SplashScreen.preventAutoHideAsync();

const AniFlixNavigationTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: AniFlixColors.accent,
    background: AniFlixColors.bg,
    card: AniFlixColors.bgElevated,
    text: AniFlixColors.text,
    border: AniFlixColors.glassBorderSubtle,
    notification: AniFlixColors.accent,
  },
};

export default function RootLayout() {
  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  return (
    <AniFlixProvider>
      <ThemeProvider value={AniFlixNavigationTheme}>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            title: 'ANIFLIX',
            headerShown: false,
            contentStyle: { backgroundColor: AniFlixColors.bg },
            animation: 'fade_from_bottom',
          }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="anime/index" />
          <Stack.Screen name="movies/index" />
          <Stack.Screen name="anime/[id]" />
          <Stack.Screen name="movie/[id]" />
          <Stack.Screen name="player/[id]" options={{ animation: 'fade' }} />
          <Stack.Screen name="settings" />
          <Stack.Screen name="providers/index" />
          <Stack.Screen name="providers/[id]" />
          <Stack.Screen name="legal/index" />
          <Stack.Screen name="legal/[slug]" />
        </Stack>
      </ThemeProvider>
    </AniFlixProvider>
  );
}
