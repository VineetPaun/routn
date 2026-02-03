import '../polyfills';
import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator, StyleSheet, Text, Platform } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { initializeDatabase } from '@/db';
import { useWorkoutStore, useAchievement } from '@/store';
import { AchievementToast } from '@/components/animations';
import { colors, fontSize, spacing } from '@/constants/theme';
import '../global.css';

export default function RootLayout() {
  const [isDbReady, setIsDbReady] = useState(false);
  const loadActiveWorkout = useWorkoutStore((state) => state.loadActiveWorkout);
  const achievement = useAchievement();
  const isWeb = Platform.OS === 'web';

  useEffect(() => {
    async function init() {
      if (isWeb) return;
      try {
        await initializeDatabase();
        await loadActiveWorkout();
        setIsDbReady(true);
      } catch (error) {
        console.error('Failed to initialize database:', error);
        setIsDbReady(true); // Still show app even if DB fails
      }
    }
    init();
  }, [isWeb, loadActiveWorkout]);

  // Check if running on web - SQLite doesn't work on web
  if (isWeb) {
    return (
      <View style={styles.webError}>
        <Text style={styles.webErrorTitle}>ROUTN</Text>
        <Text style={styles.webErrorText}>
          This app requires iOS or Android.{'\n'}
          Please run on a mobile device or emulator.
        </Text>
        <Text style={styles.webErrorHint}>
          Use: npx expo start --android{'\n'}
          Or: npx expo start --ios
        </Text>
      </View>
    );
  }

  if (!isDbReady) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={colors.text.primary} />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={styles.container}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg.primary },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="workout/[id]"
          options={{
            presentation: 'card',
            gestureEnabled: false,
          }}
        />
        <Stack.Screen
          name="exercise/picker"
          options={{
            presentation: 'modal',
            animation: 'slide_from_bottom',
          }}
        />
        <Stack.Screen
          name="exercise/[id]"
          options={{
            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="exercise/create"
          options={{
            presentation: 'modal',
            animation: 'slide_from_bottom',
          }}
        />
        <Stack.Screen
          name="routine/[id]"
          options={{
            presentation: 'card',
          }}
        />
        <Stack.Screen
          name="routine/create"
          options={{
            presentation: 'modal',
            animation: 'slide_from_bottom',
          }}
        />
        <Stack.Screen
          name="onboarding"
          options={{
            presentation: 'fullScreenModal',
            gestureEnabled: false,
          }}
        />
      </Stack>
      <StatusBar style="light" />
      <AchievementToast
        visible={achievement.visible}
        title={achievement.title}
        subtitle={achievement.subtitle}
      />
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg.primary,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg.primary,
  },
  webError: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg.primary,
    padding: spacing.xl,
  },
  webErrorTitle: {
    fontSize: fontSize['3xl'],
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.lg,
  },
  webErrorText: {
    fontSize: fontSize.base,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: spacing.lg,
  },
  webErrorHint: {
    fontSize: fontSize.sm,
    color: colors.text.muted,
    textAlign: 'center',
  },
});
