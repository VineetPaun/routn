import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withRepeat,
  withSequence,
  cancelAnimation,
  Easing,
  useReducedMotion,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { colors, fontSize, spacing, borderRadius, animation } from '@/constants/theme';
import { useRestTimer, useUIStore, useSettingsStore } from '@/store';

export function RestTimer() {
  const { isRunning, endTime, duration } = useRestTimer();
  const { stopRestTimer } = useUIStore();
  const { vibrateOnTimerEnd, restTimerDuration } = useSettingsStore();
  const [timeLeft, setTimeLeft] = useState(0);
  const pulseScale = useSharedValue(1);
  const progress = useSharedValue(0);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!isRunning || !endTime) {
      setTimeLeft(0);
      progress.value = 0;
      return;
    }

    const updateTimer = () => {
      const remaining = Math.max(0, endTime - Date.now());
      const seconds = Math.ceil(remaining / 1000);
      setTimeLeft(seconds);
      const nextProgress = 1 - remaining / (duration * 1000);
      progress.value = reduceMotion
        ? nextProgress
        : withTiming(nextProgress, { duration: 100 });

      if (remaining <= 0) {
        if (vibrateOnTimerEnd) {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }
        stopRestTimer();
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 100);

    return () => clearInterval(interval);
  }, [isRunning, endTime, duration, vibrateOnTimerEnd, stopRestTimer]);

  useEffect(() => {
    if (reduceMotion) return;
    if (isRunning && timeLeft <= 5 && timeLeft > 0) {
      pulseScale.value = withSequence(
        withTiming(1.05, { duration: 100 }),
        withTiming(1, { duration: 100 })
      );
    }
  }, [timeLeft, isRunning, reduceMotion]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
  }));

  const progressStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }));

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (!isRunning) {
    return null;
  }

  return (
    <Animated.View style={[styles.container, animatedStyle]}>
      <View style={styles.content}>
        <View style={styles.timerInfo}>
          <Ionicons name="timer-outline" size={20} color={colors.text.primary} />
          <Text style={styles.label}>Rest</Text>
          <Text style={styles.time}>{formatTime(timeLeft)}</Text>
        </View>
        
        <View style={styles.progressContainer}>
          <Animated.View style={[styles.progressBar, progressStyle]} />
        </View>
        
        <Pressable onPress={stopRestTimer} style={styles.skipButton}>
          <Text style={styles.skipText}>Skip</Text>
        </Pressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.bg.elevated,
    borderRadius: borderRadius.lg,
    marginHorizontal: spacing.md,
    marginBottom: spacing.md,
    overflow: 'hidden',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    gap: spacing.md,
  },
  timerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  label: {
    fontSize: fontSize.sm,
    color: colors.text.secondary,
  },
  time: {
    fontSize: fontSize.xl,
    fontWeight: '700',
    color: colors.text.primary,
    fontVariant: ['tabular-nums'],
  },
  progressContainer: {
    flex: 1,
    height: 4,
    backgroundColor: colors.bg.tertiary,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: colors.accent.blue,
    borderRadius: borderRadius.full,
  },
  skipButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  skipText: {
    fontSize: fontSize.sm,
    color: colors.text.secondary,
    fontWeight: '500',
  },
});
