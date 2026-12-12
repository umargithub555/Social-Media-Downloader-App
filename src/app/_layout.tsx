import { Stack } from 'expo-router';
import { ShareIntentProvider } from 'expo-share-intent';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PreviewPickerModal } from '@/components/PreviewPickerModal';
import { ToastBanner } from '@/components/ToastBanner';
import { COLORS } from '@/constants/theme';
import { DownloaderProvider } from '@/context/DownloaderContext';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ShareIntentProvider
        options={{
          resetOnBackground: true,
        }}
      >
        <DownloaderProvider>
          <StatusBar style="light" />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: COLORS.bg },
            }}
          >
            <Stack.Screen name="(tabs)" />
          </Stack>
          <PreviewPickerModal />
          <ToastBanner />
        </DownloaderProvider>
      </ShareIntentProvider>
    </SafeAreaProvider>
  );
}
