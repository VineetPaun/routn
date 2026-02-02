import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SetRow } from './SetRow';
import { Card, Button } from '@/components/ui';
import { colors, fontSize, spacing, borderRadius } from '@/constants/theme';
import type { ActiveWorkoutExercise, SetData } from '@/types';
import { MUSCLE_GROUP_LABELS, type MuscleGroup } from '@/types';

interface ExerciseCardProps {
  exercise: ActiveWorkoutExercise;
  previousSets?: { weight: number; reps: number }[] | null;
  onAddSet: () => void;
  onUpdateSet: (setId: string, data: Partial<SetData>) => void;
  onDeleteSet: (setId: string) => void;
  onCompleteSet: (setId: string, weight: number, reps: number) => void;
  onRemoveExercise: () => void;
  onShowHistory?: () => void;
  recentPRSetIds?: string[];
}

export function ExerciseCard({
  exercise,
  previousSets,
  onAddSet,
  onUpdateSet,
  onDeleteSet,
  onCompleteSet,
  onRemoveExercise,
  onShowHistory,
  recentPRSetIds = [],
}: ExerciseCardProps) {
  const workingSets = exercise.sets.filter((s) => !s.isWarmup);
  const completedSets = workingSets.filter((s) => s.completedAt !== null);

  return (
    <Card variant="default" padding="none" style={styles.container}>
      <Pressable onPress={onShowHistory} style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.exerciseName}>{exercise.exerciseName}</Text>
          <Text style={styles.muscleGroup}>
            {MUSCLE_GROUP_LABELS[exercise.muscleGroup as MuscleGroup] ?? exercise.muscleGroup}
          </Text>
        </View>
        <View style={styles.headerRight}>
          <Text style={styles.setCount}>
            {completedSets.length}/{workingSets.length}
          </Text>
          <Pressable onPress={onRemoveExercise} hitSlop={8}>
            <Ionicons name="close" size={20} color={colors.text.muted} />
          </Pressable>
        </View>
      </Pressable>

      <View style={styles.setsContainer}>
        <View style={styles.setsHeader}>
          <Text style={styles.setsHeaderText}>Set</Text>
          <Text style={[styles.setsHeaderText, styles.setsHeaderCenter]}>Weight × Reps</Text>
          <Text style={[styles.setsHeaderText, styles.setsHeaderRight]}>Done</Text>
        </View>

        {exercise.sets.map((set, index) => {
          const workingSetIndex = exercise.sets
            .slice(0, index + 1)
            .filter((s) => !s.isWarmup).length;

          return (
            <SetRow
              key={set.id}
              set={set}
              setNumber={set.isWarmup ? 0 : workingSetIndex}
              previousSet={previousSets?.[index] ?? null}
              onUpdate={(data) => onUpdateSet(set.id, data)}
              onDelete={() => onDeleteSet(set.id)}
              onComplete={(weight, reps) => onCompleteSet(set.id, weight, reps)}
              showPRBadge={recentPRSetIds.includes(set.id)}
            />
          );
        })}
      </View>

      <View style={styles.footer}>
        <Button
          title="Add Set"
          variant="ghost"
          size="sm"
          onPress={onAddSet}
          icon={<Ionicons name="add" size={18} color={colors.text.primary} />}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.md,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  headerLeft: {
    flex: 1,
  },
  exerciseName: {
    fontSize: fontSize.lg,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: 2,
  },
  muscleGroup: {
    fontSize: fontSize.sm,
    color: colors.text.secondary,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  setCount: {
    fontSize: fontSize.sm,
    color: colors.text.secondary,
    fontWeight: '500',
  },
  setsContainer: {
    backgroundColor: colors.bg.secondary,
  },
  setsHeader: {
    flexDirection: 'row',
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.bg.tertiary,
  },
  setsHeaderText: {
    fontSize: fontSize.xs,
    color: colors.text.muted,
    fontWeight: '500',
    textTransform: 'uppercase',
  },
  setsHeaderCenter: {
    flex: 1,
    textAlign: 'center',
  },
  setsHeaderRight: {
    width: 80,
    textAlign: 'right',
  },
  footer: {
    padding: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
    alignItems: 'center',
  },
});
