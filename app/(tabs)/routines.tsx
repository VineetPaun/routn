import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Card, Button, EmptyState } from '@/components/ui';
import { colors, fontSize, spacing, borderRadius } from '@/constants/theme';
import { useWorkoutStore } from '@/store';
import * as db from '@/db';
import type { RoutineSummary } from '@/types';

export default function RoutinesScreen() {
  const router = useRouter();
  const { startWorkout } = useWorkoutStore();
  const [routines, setRoutines] = useState<RoutineSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadRoutines = useCallback(async () => {
    setIsLoading(true);
    const allRoutines = await db.getAllRoutines();
    setRoutines(allRoutines);
    setIsLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadRoutines();
    }, [loadRoutines])
  );


  const handleStartFromRoutine = async (routine: RoutineSummary) => {
    const workoutId = await startWorkout(routine.id, routine.name);
    router.push(`/workout/${workoutId}` as any);
  };

  const handleDeleteRoutine = (routine: RoutineSummary) => {
    Alert.alert(
      'Delete Routine',
      `Are you sure you want to delete "${routine.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await db.deleteRoutine(routine.id);
            loadRoutines();
          },
        },
      ]
    );
  };

  const formatLastUsed = (timestamp: number | null) => {
    if (!timestamp) return 'Never used';
    
    const date = new Date(timestamp);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Used today';
    if (diffDays === 1) return 'Used yesterday';
    if (diffDays < 7) return `Used ${diffDays} days ago`;
    if (diffDays < 30) return `Used ${Math.floor(diffDays / 7)} weeks ago`;
    return `Used ${Math.floor(diffDays / 30)} months ago`;
  };

  const renderRoutineItem = ({ item }: { item: RoutineSummary }) => (
    <Card style={styles.routineCard}>
      <Pressable
        style={styles.routineContent}
        onPress={() => router.push(`/routine/${item.id}` as any)}
      >
        <View style={styles.routineInfo}>
          <Text style={styles.routineName}>{item.name}</Text>
          {item.description && (
            <Text style={styles.routineDescription} numberOfLines={1}>
              {item.description}
            </Text>
          )}
          <View style={styles.routineMeta}>
            <Text style={styles.routineMetaText}>
              {item.exerciseCount} exercises
            </Text>
            <Text style={styles.routineMetaDot}>•</Text>
            <Text style={styles.routineMetaText}>
              {formatLastUsed(item.lastUsedAt)}
            </Text>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.text.muted} />
      </Pressable>
      
      <View style={styles.routineActions}>
        <Button
          title="Start"
          size="sm"
          onPress={() => handleStartFromRoutine(item)}
          icon={<Ionicons name="play" size={16} color={colors.bg.primary} />}
        />
        <Pressable
          style={styles.deleteButton}
          onPress={() => handleDeleteRoutine(item)}
          hitSlop={8}
        >
          <Ionicons name="trash-outline" size={20} color={colors.accent.red} />
        </Pressable>
      </View>
    </Card>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Routines</Text>
        <Pressable onPress={() => router.push('/routine/create' as any)} hitSlop={8}>
          <Ionicons name="add" size={28} color={colors.text.primary} />
        </Pressable>
      </View>

      {routines.length === 0 && !isLoading ? (
        <EmptyState
          title="No routines yet"
          description="Create a routine to quickly start workouts with your favorite exercises"
          icon={<Ionicons name="copy-outline" size={48} color={colors.text.muted} />}
          action={
            <Button
              title="Create Routine"
              onPress={() => router.push('/routine/create' as any)}
              icon={<Ionicons name="add" size={18} color={colors.bg.primary} />}
            />
          }
        />
      ) : (
        <FlatList
          data={routines}
          keyExtractor={(item) => item.id}
          renderItem={renderRoutineItem}
          contentContainerStyle={styles.listContent}
          refreshing={isLoading}
          onRefresh={loadRoutines}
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  routineCard: {
    marginBottom: spacing.md,
  },
  routineContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  routineInfo: {
    flex: 1,
  },
  routineName: {
    fontSize: fontSize.lg,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  routineDescription: {
    fontSize: fontSize.sm,
    color: colors.text.secondary,
    marginBottom: spacing.xs,
  },
  routineMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  routineMetaText: {
    fontSize: fontSize.sm,
    color: colors.text.tertiary,
  },
  routineMetaDot: {
    color: colors.text.muted,
    marginHorizontal: spacing.xs,
  },
  routineActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
  },
  deleteButton: {
    padding: spacing.sm,
  },
});
