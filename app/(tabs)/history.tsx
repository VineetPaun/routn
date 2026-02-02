import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Card, EmptyState } from '@/components/ui';
import { colors, fontSize, spacing, borderRadius } from '@/constants/theme';
import * as db from '@/db';
import type { WorkoutSummary } from '@/types';

export default function HistoryScreen() {
  const router = useRouter();
  const [workouts, setWorkouts] = useState<WorkoutSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadWorkouts();
  }, []);

  const loadWorkouts = async () => {
    setIsLoading(true);
    const recentWorkouts = await db.getRecentWorkouts(50);
    setWorkouts(recentWorkouts);
    setIsLoading(false);
  };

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

  const formatVolume = (vol: number) => {
    if (vol >= 1000) {
      return `${(vol / 1000).toFixed(1)}k kg`;
    }
    return `${vol.toFixed(0)} kg`;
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
          {formatVolume(workout.totalVolume)} total volume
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
          refreshing={isLoading}
          onRefresh={loadWorkouts}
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
