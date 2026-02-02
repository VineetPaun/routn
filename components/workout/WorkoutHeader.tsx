import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fontSize, spacing } from '@/constants/theme';

interface WorkoutHeaderProps {
  duration: number; // in seconds
  exerciseCount: number;
  setCount: number;
  volume: number;
}

export function WorkoutHeader({
  duration,
  exerciseCount,
  setCount,
  volume,
}: WorkoutHeaderProps) {
  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatVolume = (vol: number) => {
    if (vol >= 1000) {
      return `${(vol / 1000).toFixed(1)}k`;
    }
    return vol.toFixed(0);
  };

  return (
    <View style={styles.container}>
      <View style={styles.stat}>
        <Ionicons name="time-outline" size={18} color={colors.text.secondary} />
        <Text style={styles.statValue}>{formatDuration(duration)}</Text>
      </View>

      <View style={styles.divider} />

      <View style={styles.stat}>
        <Ionicons name="barbell-outline" size={18} color={colors.text.secondary} />
        <Text style={styles.statValue}>{exerciseCount}</Text>
        <Text style={styles.statLabel}>exercises</Text>
      </View>

      <View style={styles.divider} />

      <View style={styles.stat}>
        <Ionicons name="layers-outline" size={18} color={colors.text.secondary} />
        <Text style={styles.statValue}>{setCount}</Text>
        <Text style={styles.statLabel}>sets</Text>
      </View>

      <View style={styles.divider} />

      <View style={styles.stat}>
        <Ionicons name="trending-up-outline" size={18} color={colors.text.secondary} />
        <Text style={styles.statValue}>{formatVolume(volume)}</Text>
        <Text style={styles.statLabel}>kg</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: colors.bg.secondary,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  stat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  statValue: {
    fontSize: fontSize.base,
    fontWeight: '600',
    color: colors.text.primary,
    fontVariant: ['tabular-nums'],
  },
  statLabel: {
    fontSize: fontSize.sm,
    color: colors.text.secondary,
  },
  divider: {
    width: 1,
    height: 20,
    backgroundColor: colors.border.subtle,
  },
});
