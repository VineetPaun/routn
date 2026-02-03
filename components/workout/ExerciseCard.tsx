import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, Pressable, StyleSheet, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SetRow } from './SetRow';
import { Card, Button } from '@/components/ui';
import { colors, fontSize, spacing, borderRadius, gymMode } from '@/constants/theme';
import type { ActiveWorkoutExercise, SetData, MuscleGroup } from '@/types';
import { MUSCLE_GROUP_LABELS } from '@/types';
import { useUnits, useGymModeEnabled } from '@/store';
import { formatWeight, convertWeight } from '@/utils';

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
  onUpdateNotes?: (notes: string | null) => void;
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
  onUpdateNotes,
}: ExerciseCardProps) {
  const workingSets = exercise.sets.filter((s) => !s.isWarmup);
  const completedSets = workingSets.filter((s) => s.completedAt !== null);
  const units = useUnits();
  const gymModeEnabled = useGymModeEnabled();
  const [notesExpanded, setNotesExpanded] = useState(!!exercise.notes);
  const [notes, setNotes] = useState(exercise.notes ?? '');

  useEffect(() => {
    setNotes(exercise.notes ?? '');
    if (exercise.notes) {
      setNotesExpanded(true);
    }
  }, [exercise.notes]);

  const suggestion = useMemo(() => {
    const lastCompleted = [...exercise.sets]
      .reverse()
      .find((set) => set.completedAt && set.weight && set.reps && !set.isWarmup);
    if (!lastCompleted?.weight) return null;
    const increment = units === 'kg' ? 2.5 : 5;
    const incrementKg = convertWeight(increment, units, 'kg');
    const suggestedKg = lastCompleted.weight + incrementKg;
    return {
      label: formatWeight(suggestedKg, units),
      increment,
    };
  }, [exercise.sets, units]);

  return (
    <Card variant="default" padding="none" style={styles.container}>
      <View style={styles.header}>
        <Pressable
          onPress={onShowHistory}
          style={styles.headerLeft}
          disabled={!onShowHistory}
        >
          <Text style={[styles.exerciseName, gymModeEnabled && styles.exerciseNameGym]}>
            {exercise.exerciseName}
          </Text>
          <Text style={styles.muscleGroup}>
            {MUSCLE_GROUP_LABELS[exercise.muscleGroup as MuscleGroup] ?? exercise.muscleGroup}
          </Text>
          {suggestion && (
            <Text style={styles.suggestion}>
              Suggested next: {suggestion.label} (+{suggestion.increment} {units})
            </Text>
          )}
        </Pressable>
        <View style={styles.headerRight}>
          <Text style={styles.setCount}>
            {completedSets.length}/{workingSets.length}
          </Text>
          <Pressable onPress={onRemoveExercise} hitSlop={8}>
            <Ionicons name="close" size={20} color={colors.text.muted} />
          </Pressable>
        </View>
      </View>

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
          size={gymModeEnabled ? 'md' : 'sm'}
          onPress={onAddSet}
          icon={<Ionicons name="add" size={18} color={colors.text.primary} />}
        />
        {onUpdateNotes && (
          <Pressable
            style={styles.notesToggle}
            onPress={() => {
              if (notesExpanded && notes.trim().length === 0) {
                onUpdateNotes(null);
              }
              setNotesExpanded((prev) => !prev);
            }}
          >
            <Ionicons name="document-text-outline" size={16} color={colors.text.secondary} />
            <Text style={styles.notesToggleText}>
              {notesExpanded ? 'Hide Notes' : 'Notes'}
            </Text>
          </Pressable>
        )}
      </View>

      {notesExpanded && onUpdateNotes && (
        <View style={styles.notesContainer}>
          <TextInput
            style={styles.notesInput}
            value={notes}
            onChangeText={setNotes}
            placeholder="Exercise notes..."
            placeholderTextColor={colors.text.muted}
            multiline
            numberOfLines={2}
            textAlignVertical="top"
            onBlur={() => onUpdateNotes(notes.trim() ? notes.trim() : null)}
          />
        </View>
      )}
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
  exerciseNameGym: {
    fontSize: gymMode.fontSize.lg,
  },
  muscleGroup: {
    fontSize: fontSize.sm,
    color: colors.text.secondary,
  },
  suggestion: {
    marginTop: 4,
    fontSize: fontSize.xs,
    color: colors.text.tertiary,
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
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  notesToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  notesToggleText: {
    fontSize: fontSize.sm,
    color: colors.text.secondary,
  },
  notesContainer: {
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
    padding: spacing.md,
    backgroundColor: colors.bg.secondary,
  },
  notesInput: {
    backgroundColor: colors.bg.tertiary,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    color: colors.text.primary,
    fontSize: fontSize.base,
  },
});
