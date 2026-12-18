// app/_layout.tsx
import React, { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import {
  DMSans_500Medium,
  DMSans_600SemiBold,
  DMSans_700Bold,
} from '@expo-google-fonts/dm-sans';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AnimatedSplash } from '../src/components/AnimatedSplash';
import { AuthProvider } from '../src/context/AuthContext';
import { PortfolioProvider } from '../src/context/PortfolioContext';
import { StockDirectoryProvider } from '../src/context/StockDirectoryContext';
import { WatchlistProvider } from '../src/context/WatchlistContext';
import { ThemeProvider, useTheme } from '../src/theme/ThemeContext';

function RootStack() {
  const { isDark, colors } = useTheme();
  const [showSplash, setShowSplash] = useState(true);
  const handleSplashFinish = useCallback(() => setShowSplash(false), []);

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
          animation: 'fade_from_bottom',
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="stock/[ticker]" />
        <Stack.Screen name="chart/[ticker]" />
        <Stack.Screen name="auth" />
      </Stack>
      {showSplash && <AnimatedSplash onFinish={handleSplashFinish} />}
    </>
  );
}

export default function RootLayout() {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    if (document.getElementById('ml-web-input-reset')) return;
    const styleEl = document.createElement('style');
    styleEl.id = 'ml-web-input-reset';
    styleEl.textContent = `
      input, textarea, select, [contenteditable="true"] {
        outline: none !important;
        box-shadow: none !important;
      }
      input:focus, textarea:focus, select:focus, [contenteditable="true"]:focus,
      input:focus-visible, textarea:focus-visible, select:focus-visible {
        outline: none !important;
        box-shadow: none !important;
      }
    `;
    document.head.appendChild(styleEl);
  }, []);

  useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    DMSans_500Medium,
    DMSans_600SemiBold,
    DMSans_700Bold,
  });

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <StockDirectoryProvider>
            <WatchlistProvider>
              <PortfolioProvider>
                <RootStack />
              </PortfolioProvider>
            </WatchlistProvider>
          </StockDirectoryProvider>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
