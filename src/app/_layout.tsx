import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { initializePoseCraftML } from '../engine/poseDetection';
import { COLORS } from '../utils/constants';

// Prevent the splash screen from auto-hiding until we load fonts
SplashScreen.preventAutoHideAsync().catch(() => { });

export default function RootLayout() {
  useEffect(() => {
    async function prepareApp() {
      try {
        // Initialize Software Mansion ExecuTorch AI engine
        initializePoseCraftML();
      } catch (e) {
        console.warn('Failed to initialize PoseCraft ML:', e);
      } finally {
        await SplashScreen.hideAsync().catch(() => { });
      }
    }

    prepareApp();
  }, []);

  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: COLORS.bgPrimary },
          animation: 'fade',
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="camera" />
        <Stack.Screen name="gallery" />
      </Stack>
    </>
  );
}
