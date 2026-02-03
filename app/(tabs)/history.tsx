import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Card, EmptyState } from '@/components/ui';
import { colors, fontSize, spacing, borderRadius } from '@/constants/theme';
import { useSettingsStore } from '@/store';
import { MUSCLE_GROUP_LABELS } from '@/constants/muscles';
import * as db from '@/db';
import type { WorkoutSummary, WeeklyVolume, StreakData } from '@/types';
import { formatVolume } from '@/utils';

export default function HistoryScreen() {
  const units = useSettingsStore((state) => state.units);
  const [workouts, setWorkouts] = useState<WorkoutSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [streakData, setStreakData] = useState<StreakData | null>(null);
  const [weeklyVolume, setWeeklyVolume] = useState<WeeklyVolume | null>(null);
  const [weekOffset, setWeekOffset] = useState(0);

  const loadWorkouts = React.useCallback(async () => {
    setIsLoading(true);
    const [recentWorkouts, streak] = await Promise.all([
      db.getRecentWorkouts(50),
      db.getStreakData(),
    ]);
    setWorkouts(recentWorkouts);
    setStreakData(streak);
    setIsLoading(false);
  }, []);

  const loadWeeklyVolume = React.useCallback(async () => {
    const volume = await db.getWeeklyVolumeByMuscle(weekOffset);
    setWeeklyVolume(volume);
  }, [weekOffset]);

  useEffect(() => {
    loadWorkouts();
  }, [loadWorkouts]);

  useFocusEffect(
    React.useCallback(() => {
      loadWorkouts();
      loadWeeklyVolume();
    }, [loadWorkouts, loadWeeklyVolume])
  );

  useEffect(() => {
    loadWeeklyVolume();
  }, [loadWeeklyVolume]);

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatDuration = (seconds: number | null) => {
    if (!seconds) return '—';
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins}m`;
  };

  const formatVolumeLabel = (vol: number) => {
    return `${formatVolume(vol, units)} ${units}`;
  };

  // Group workouts by date
  const groupedWorkouts = workouts.reduce((groups, workout) => {
    const date = formatDate(workout.startedAt);
    if (!groups[date]) {
      groups[date] = [];
    }
    groups[date].push(workout);
    return groups;
  }, {} as Record<string, WorkoutSummary[]>);

  const sections = Object.entries(groupedWorkouts).map(([date, items]) => ({
    date,
    data: items,
  }));

  const volumeInsights = useMemo(() => {
    if (!weeklyVolume) return [];
    const groups = weeklyVolume.muscleGroups.filter((g) => g.volume > 0);
    const avg =
      groups.length > 0
        ? groups.reduce((sum, g) => sum + g.volume, 0) / groups.length
        : 0;
    return weeklyVolume.muscleGroups
      .filter((g) => g.volume > 0)
      .sort((a, b) => b.volume - a.volume)
      .map((g) => {
        let status: 'low' | 'balanced' | 'high' = 'balanced';
        if (avg > 0 && g.volume < avg * 0.7) status = 'low';
        if (avg > 0 && g.volume > avg * 1.3) status = 'high';
        return { ...g, status };
      });
  }, [weeklyVolume]);

  const maxWeeklyVolume = useMemo(() => {
    if (volumeInsights.length === 0) return 0;
    return Math.max(...volumeInsights.map((g) => g.volume));
  }, [volumeInsights]);

  const renderHeader = () => (
    <View style={styles.statsHeader}>
      <Text style={styles.sectionTitle}>Progress</Text>
      <View style={styles.statsGrid}>
        <Card style={styles.statCard}>
          <Text style={styles.statLabel}>Current Streak</Text>
          <Text style={styles.statValue}>
            {streakData?.currentStreak ?? 0} days
          </Text>
        </Card>
        <Card style={styles.statCard}>
          <Text style={styles.statLabel}>Longest Streak</Text>
          <Text style={styles.statValue}>
            {streakData?.longestStreak ?? 0} days
          </Text>
        </Card>
        <Card style={styles.statCard}>
          <Text style={styles.statLabel}>This Week</Text>
          <Text style={styles.statValue}>
            {streakData?.thisWeekWorkouts ?? 0} workouts
          </Text>
        </Card>
      </View>

      <Text style={styles.sectionTitle}>Weekly Volume</Text>
      <View style={styles.weekSelector}>
        <Pressable
          style={[styles.weekChip, weekOffset === 0 && styles.weekChipActive]}
          onPress={() => setWeekOffset(0)}
        >
          <Text style={[styles.weekChipText, weekOffset === 0 && styles.weekChipTextActive]}>
            This Week
          </Text>
        </Pressable>
        <Pressable
          style={[styles.weekChip, weekOffset === 1 && styles.weekChipActive]}
          onPress={() => setWeekOffset(1)}
        >
          <Text style={[styles.weekChipText, weekOffset === 1 && styles.weekChipTextActive]}>
            Last Week
          </Text>
        </Pressable>
      </View>

      {weeklyVolume && (
        <Text style={styles.weekTotal}>
          Total: {formatVolumeLabel(weeklyVolume.totalVolume)}
        </Text>
      )}

      {volumeInsights.length === 0 ? (
        <Card style={styles.emptyVolumeCard}>
          <Text style={styles.emptyText}>No volume data yet</Text>
        </Card>
      ) : (
        <View style={styles.volumeList}>
          {volumeInsights.map((group) => {
            const widthPercent =
              maxWeeklyVolume > 0 ? Math.round((group.volume / maxWeeklyVolume) * 100) : 0;
            return (
              <View key={group.muscleGroup} style={styles.volumeRow}>
                <View style={styles.volumeLabelRow}>
                  <Text style={styles.volumeLabel}>
                    {MUSCLE_GROUP_LABELS[group.muscleGroup as keyof typeof MUSCLE_GROUP_LABELS]}
                  </Text>
                  <Text style={styles.volumeValue}>
                    {formatVolumeLabel(group.volume)}
                  </Text>
                </View>
                <View style={styles.volumeBar}>
                  <View style={[styles.volumeFill, { width: `${widthPercent}%` }]} />
                </View>
                <Text
                  style={[
                    styles.imbalanceText,
                    group.status === 'low' && styles.imbalanceLow,
                    group.status === 'high' && styles.imbalanceHigh,
                  ]}
                >
                  {group.status === 'balanced' ? 'Balanced' : group.status === 'low' ? 'Low' : 'High'}
                </Text>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );

  const renderWorkoutItem = (workout: WorkoutSummary) => (
    <Card key={workout.id} style={styles.workoutCard}>
      <View style={styles.workoutHeader}>
        <Text style={styles.workoutName}>{workout.name || 'Workout'}</Text>
        {workout.hasPR && (
          <View style={styles.prBadge}>
            <Text style={styles.prBadgeText}>PR</Text>
          </View>
        )}
      </View>
      
      <View style={styles.workoutStats}>
        <View style={styles.stat}>
          <Ionicons name="barbell-outline" size={16} color={colors.text.secondary} />
          <Text style={styles.statText}>{workout.exerciseCount} exercises</Text>
        </View>
        <View style={styles.stat}>
          <Ionicons name="layers-outline" size={16} color={colors.text.secondary} />
          <Text style={styles.statText}>{workout.totalSets} sets</Text>
        </View>
        <View style={styles.stat}>
          <Ionicons name="time-outline" size={16} color={colors.text.secondary} />
          <Text style={styles.statText}>{formatDuration(workout.durationSeconds)}</Text>
        </View>
      </View>
      
      {workout.totalVolume > 0 && (
        <Text style={styles.volumeText}>
          {formatVolumeLabel(workout.totalVolume)} total volume
        </Text>
      )}
    </Card>
  );

  const renderSection = ({ item }: { item: { date: string; data: WorkoutSummary[] } }) => (
    <View style={styles.section}>
      <Text style={styles.sectionHeader}>{item.date}</Text>
      {item.data.map(renderWorkoutItem)}
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>History</Text>
      </View>

      {workouts.length === 0 && !isLoading ? (
        <EmptyState
          title="No workout history"
          description="Complete your first workout to see it here"
          icon={<Ionicons name="time-outline" size={48} color={colors.text.muted} />}
        />
      ) : (
        <FlatList
          data={sections}
          keyExtractor={(item) => item.date}
          renderItem={renderSection}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={renderHeader}
          refreshing={isLoading}
          onRefresh={async () => {
            await loadWorkouts();
            await loadWeeklyVolume();
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg.primary,
  },
  header: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  title: {
    fontSize: fontSize['3xl'],
    fontWeight: '700',
    color: colors.text.primary,
  },
  listContent: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
  },
  statsHeader: {
    marginBottom: spacing.lg,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  statCard: {
    flex: 1,
    minWidth: '30%',
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  statLabel: {
    fontSize: fontSize.xs,
    color: colors.text.muted,
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  statValue: {
    fontSize: fontSize.lg,
    fontWeight: '700',
    color: colors.text.primary,
  },
  weekSelector: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  weekChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    backgroundColor: colors.bg.tertiary,
  },
  weekChipActive: {
    backgroundColor: colors.text.primary,
  },
  weekChipText: {
    fontSize: fontSize.sm,
    color: colors.text.secondary,
    fontWeight: '500',
  },
  weekChipTextActive: {
    color: colors.bg.primary,
  },
  weekTotal: {
    fontSize: fontSize.sm,
    color: colors.text.secondary,
    marginBottom: spacing.md,
  },
  emptyVolumeCard: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  emptyText: {
    fontSize: fontSize.sm,
    color: colors.text.secondary,
  },
  volumeList: {
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  volumeRow: {
    gap: spacing.xs,
  },
  volumeLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  volumeLabel: {
    fontSize: fontSize.sm,
    color: colors.text.primary,
    fontWeight: '500',
  },
  volumeValue: {
    fontSize: fontSize.sm,
    color: colors.text.secondary,
  },
  volumeBar: {
    height: 6,
    backgroundColor: colors.bg.tertiary,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
  },
  volumeFill: {
    height: '100%',
    backgroundColor: colors.accent.blue,
    borderRadius: borderRadius.full,
  },
  imbalanceText: {
    fontSize: fontSize.xs,
    color: colors.text.muted,
  },
  imbalanceLow: {
    color: colors.accent.amber,
  },
  imbalanceHigh: {
    color: colors.accent.blue,
  },
  section: {
    marginBottom: spacing.lg,
  },
  sectionHeader: {
    fontSize: fontSize.sm,
    fontWeight: '600',
    color: colors.text.secondary,
    marginBottom: spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  sectionTitle: {
    fontSize: fontSize.sm,
    fontWeight: '600',
    color: colors.text.secondary,
    marginBottom: spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  workoutCard: {
    marginBottom: spacing.sm,
  },
  workoutHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  workoutName: {
    fontSize: fontSize.lg,
    fontWeight: '600',
    color: colors.text.primary,
  },
  prBadge: {
    backgroundColor: `${colors.accent.green}20`,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  prBadgeText: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    color: colors.accent.green,
  },
  workoutStats: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.sm,
  },
  stat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  statText: {
    fontSize: fontSize.sm,
    color: colors.text.secondary,
  },
  volumeText: {
    fontSize: fontSize.sm,
    color: colors.text.tertiary,
  },
});
