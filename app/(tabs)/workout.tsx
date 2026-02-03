import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Button, Card, EmptyState } from '@/components/ui';
import { colors, fontSize, spacing, borderRadius } from '@/constants/theme';
import { useWorkoutStore, useIsWorkoutActive, useActiveWorkout } from '@/store';
import * as db from '@/db';
import type { WorkoutSummary, RoutineSummary } from '@/types';

export default function WorkoutScreen() {
  const router = useRouter();
  const isWorkoutActive = useIsWorkoutActive();
  const activeWorkout = useActiveWorkout();
  const { startWorkout, resumeWorkout } = useWorkoutStore();
  const [recentWorkouts, setRecentWorkouts] = React.useState<WorkoutSummary[]>([]);
  const [routines, setRoutines] = React.useState<RoutineSummary[]>([]);

  React.useEffect(() => {
    loadData();
  }, [isWorkoutActive]);

  const loadData = async () => {
    const [workouts, routinesList] = await Promise.all([
      db.getRecentWorkouts(5),
      db.getAllRoutines(),
    ]);
    setRecentWorkouts(workouts);
    setRoutines(routinesList);
  };

  const handleStartEmptyWorkout = async () => {
    const workoutId = await startWorkout();
    router.push(`/workout/${workoutId}` as any);
  };

  const handleStartFromRoutine = async (routineId: string, routineName?: string) => {
    const workoutId = await startWorkout(routineId, routineName);
    router.push(`/workout/${workoutId}` as any);
  };

  const handleResumeWorkout = () => {
    if (activeWorkout) {
      router.push(`/workout/${activeWorkout.id}` as any);
    }
  };

  const formatDuration = (seconds: number | null) => {
    if (!seconds) return '—';
    const mins = Math.floor(seconds / 60);
    return `${mins} min`;
  };

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    }
    if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    }
    return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  };

  if (isWorkoutActive && activeWorkout) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <Text style={styles.title}>Workout in Progress</Text>
        </View>
        
        <View style={styles.content}>
          <Card style={styles.activeWorkoutCard}>
            <View style={styles.activeWorkoutContent}>
              <View style={styles.activeWorkoutIcon}>
                <Ionicons name="barbell" size={32} color={colors.accent.green} />
              </View>
              <View style={styles.activeWorkoutInfo}>
                <Text style={styles.activeWorkoutTitle}>
                  {activeWorkout.name || 'Quick Workout'}
                </Text>
                <Text style={styles.activeWorkoutStats}>
                  {activeWorkout.exercises.length} exercises • Started{' '}
                  {formatDate(activeWorkout.startedAt)}
                </Text>
              </View>
            </View>
            
            <Button
              title="Continue Workout"
              onPress={handleResumeWorkout}
              fullWidth
              size="lg"
            />
          </Card>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>{"Today's Workout"}</Text>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.scrollContent}>
        <Button
          title="Start Empty Workout"
          onPress={handleStartEmptyWorkout}
          fullWidth
          size="lg"
          icon={<Ionicons name="add" size={22} color={colors.bg.primary} />}
        />

        {routines.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Quick Start</Text>
              <Pressable onPress={() => router.push('/(tabs)/routines' as any)}>
                <Text style={styles.seeAll}>See all</Text>
              </Pressable>
            </View>
            
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.routinesScroll}
            >
              {routines.slice(0, 5).map((routine) => (
                <Pressable
                  key={routine.id}
                  style={styles.routineCard}
                  onPress={() => handleStartFromRoutine(routine.id, routine.name)}
                >
                  <Text style={styles.routineName} numberOfLines={1}>
                    {routine.name}
                  </Text>
                  <Text style={styles.routineExercises}>
                    {routine.exerciseCount} exercises
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        )}

        {recentWorkouts.length > 0 ? (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Recent Workouts</Text>
              <Pressable onPress={() => router.push('/(tabs)/history' as any)}>
                <Text style={styles.seeAll}>See all</Text>
              </Pressable>
            </View>
            
            {recentWorkouts.map((workout) => (
              <Card key={workout.id} style={styles.workoutCard}>
                <View style={styles.workoutHeader}>
                  <Text style={styles.workoutDate}>{formatDate(workout.startedAt)}</Text>
                  {workout.hasPR && (
                    <View style={styles.prBadge}>
                      <Text style={styles.prBadgeText}>PR</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.workoutName}>
                  {workout.name || 'Workout'}
                </Text>
                <View style={styles.workoutStats}>
                  <Text style={styles.workoutStat}>
                    {workout.exerciseCount} exercises
                  </Text>
                  <Text style={styles.workoutStatDivider}>•</Text>
                  <Text style={styles.workoutStat}>
                    {workout.totalSets} sets
                  </Text>
                  <Text style={styles.workoutStatDivider}>•</Text>
                  <Text style={styles.workoutStat}>
                    {formatDuration(workout.durationSeconds)}
                  </Text>
                </View>
              </Card>
            ))}
          </View>
        ) : (
          <View style={styles.emptyContainer}>
            <EmptyState
              title="No workouts yet"
              description="Start your first workout to begin tracking your progress"
              icon={<Ionicons name="barbell-outline" size={48} color={colors.text.muted} />}
            />
          </View>
        )}
      </ScrollView>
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
  content: {
    flex: 1,
    paddingHorizontal: spacing.md,
  },
  scrollContent: {
    paddingBottom: spacing.xl,
  },
  section: {
    marginTop: spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontSize: fontSize.lg,
    fontWeight: '600',
    color: colors.text.primary,
  },
  seeAll: {
    fontSize: fontSize.sm,
    color: colors.text.secondary,
  },
  routinesScroll: {
    gap: spacing.sm,
    paddingRight: spacing.md,
  },
  routineCard: {
    backgroundColor: colors.bg.secondary,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    minWidth: 140,
  },
  routineName: {
    fontSize: fontSize.base,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  routineExercises: {
    fontSize: fontSize.sm,
    color: colors.text.secondary,
  },
  workoutCard: {
    marginBottom: spacing.sm,
  },
  workoutHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  workoutDate: {
    fontSize: fontSize.sm,
    color: colors.text.secondary,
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
  workoutName: {
    fontSize: fontSize.lg,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  workoutStats: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  workoutStat: {
    fontSize: fontSize.sm,
    color: colors.text.secondary,
  },
  workoutStatDivider: {
    color: colors.text.muted,
    marginHorizontal: spacing.xs,
  },
  activeWorkoutCard: {
    padding: spacing.lg,
  },
  activeWorkoutContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  activeWorkoutIcon: {
    width: 56,
    height: 56,
    borderRadius: borderRadius.lg,
    backgroundColor: `${colors.accent.green}20`,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  activeWorkoutInfo: {
    flex: 1,
  },
  activeWorkoutTitle: {
    fontSize: fontSize.xl,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  activeWorkoutStats: {
    fontSize: fontSize.sm,
    color: colors.text.secondary,
  },
  emptyContainer: {
    flex: 1,
    marginTop: spacing['2xl'],
  },
});
