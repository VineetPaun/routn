import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  KeyboardAvoidingView,
  Platform,
  TextInput,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { Button, EmptyState, TagChip } from '@/components/ui';
import { ExerciseCard, RestTimer, WorkoutHeader } from '@/components/workout';
import { colors, fontSize, spacing, borderRadius } from '@/constants/theme';
import {
  useWorkoutStore,
  useActiveWorkout,
  useUIStore,
  useSettingsStore,
  useRecentPRs,
} from '@/store';
import type { SetData, WorkoutTag } from '@/types';
import { WORKOUT_TAGS } from '@/types';

export default function ActiveWorkoutScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const activeWorkout = useActiveWorkout();
  const recentPRs = useRecentPRs();
  const {
    resumeWorkout,
    removeExercise,
    addSet,
    updateSet,
    deleteSet,
    completeSet,
    updateExerciseNotes,
    updateWorkoutNotes,
    updateWorkoutTags,
    completeWorkout,
    discardWorkout,
    clearRecentPRs,
  } = useWorkoutStore();
  const { startRestTimer, showAchievement } = useUIStore();
  const { restTimerEnabled, restTimerDuration, autoStartRestTimer, gymModeEnabled } =
    useSettingsStore();
  const [duration, setDuration] = useState(0);
  const [notes, setNotes] = useState('');
  const [tags, setTags] = useState<WorkoutTag[]>([]);

  useEffect(() => {
    if (id && (!activeWorkout || activeWorkout.id !== id)) {
      resumeWorkout(id);
    }
  }, [id, activeWorkout, resumeWorkout]);

  useEffect(() => {
    if (gymModeEnabled) {
      activateKeepAwakeAsync();
    }
    return () => {
      deactivateKeepAwake();
    };
  }, [gymModeEnabled]);

  useEffect(() => {
    if (!activeWorkout) return;

    const updateDuration = () => {
      const elapsed = Math.floor((Date.now() - activeWorkout.startedAt) / 1000);
      setDuration(elapsed);
    };

    updateDuration();
    const interval = setInterval(updateDuration, 1000);

    return () => clearInterval(interval);
  }, [activeWorkout]);

  useEffect(() => {
    if (activeWorkout) {
      setNotes(activeWorkout.notes ?? '');
      setTags(activeWorkout.tags as WorkoutTag[]);
    }
  }, [activeWorkout]);

  const calculateTotalVolume = useCallback(() => {
    if (!activeWorkout) return 0;
    return activeWorkout.exercises.reduce((total, exercise) => {
      return (
        total +
        exercise.sets.reduce((setTotal, set) => {
          if (set.completedAt && set.weight && set.reps) {
            return setTotal + set.weight * set.reps;
          }
          return setTotal;
        }, 0)
      );
    }, 0);
  }, [activeWorkout]);

  const calculateTotalSets = useCallback(() => {
    if (!activeWorkout) return 0;
    return activeWorkout.exercises.reduce((total, exercise) => {
      return (
        total +
        exercise.sets.filter((set) => set.completedAt !== null && !set.isWarmup).length
      );
    }, 0);
  }, [activeWorkout]);

  const handleAddExercise = () => {
    router.push('/exercise/picker' as any);
  };

  const handleAddSet = async (workoutExerciseId: string) => {
    await addSet(workoutExerciseId);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleUpdateSet = async (setId: string, data: Partial<SetData>) => {
    await updateSet(setId, data);
  };

  const handleDeleteSet = async (setId: string) => {
    await deleteSet(setId);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const handleCompleteSet = async (
    setId: string,
    weight: number,
    reps: number,
    exerciseId: string,
    exerciseName: string
  ) => {
    const { prTypes, isFirstPR } = await completeSet(setId, weight, reps, exerciseId);
    
    if (prTypes.length > 0) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (isFirstPR) {
        showAchievement('First PR', exerciseName);
      }
    } else {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }

    if (restTimerEnabled && autoStartRestTimer) {
      startRestTimer(restTimerDuration);
    }
  };

  const handleRemoveExercise = (workoutExerciseId: string, exerciseName: string) => {
    Alert.alert(
      'Remove Exercise',
      `Remove ${exerciseName} from this workout?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => removeExercise(workoutExerciseId),
        },
      ]
    );
  };

  const toggleTag = (tag: WorkoutTag) => {
    const nextTags = tags.includes(tag)
      ? tags.filter((t) => t !== tag)
      : [...tags, tag];
    setTags(nextTags);
    void updateWorkoutTags(nextTags);
  };

  const handleFinishWorkout = () => {
    if (!activeWorkout) return;

    const completedSets = activeWorkout.exercises.reduce(
      (total, ex) => total + ex.sets.filter((s) => s.completedAt).length,
      0
    );

    if (completedSets === 0) {
      Alert.alert(
        'No Completed Sets',
        'You haven\'t completed any sets. Discard this workout?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Discard',
            style: 'destructive',
            onPress: async () => {
              await discardWorkout();
              router.back();
            },
          },
        ]
      );
      return;
    }

    Alert.alert(
      'Finish Workout',
      'Are you sure you want to finish this workout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Finish',
          onPress: async () => {
            await completeWorkout();
            clearRecentPRs();
            router.back();
          },
        },
      ]
    );
  };

  const handleCancelWorkout = () => {
    Alert.alert(
      'Discard Workout',
      'Are you sure you want to discard this workout? All progress will be lost.',
      [
        { text: 'Keep Workout', style: 'cancel' },
        {
          text: 'Discard',
          style: 'destructive',
          onPress: async () => {
            await discardWorkout();
            clearRecentPRs();
            router.back();
          },
        },
      ]
    );
  };

  if (!activeWorkout) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading workout...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Get recent PR set IDs for highlighting
  const recentPRSetIds = Array.from(new Set(recentPRs.map((pr) => pr.setId)));

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <View style={styles.header}>
          <Pressable onPress={handleCancelWorkout} hitSlop={8}>
            <Ionicons name="close" size={28} color={colors.text.secondary} />
          </Pressable>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {activeWorkout.name || 'Workout'}
          </Text>
          <Button
            title="Finish"
            variant="primary"
            size={gymModeEnabled ? 'md' : 'sm'}
            onPress={handleFinishWorkout}
          />
        </View>

        <WorkoutHeader
          duration={duration}
          exerciseCount={activeWorkout.exercises.length}
          setCount={calculateTotalSets()}
          volume={calculateTotalVolume()}
        />

        <RestTimer />

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.tagsSection}>
            <Text style={styles.sectionLabel}>Quick Tags</Text>
            <View style={styles.tagsRow}>
              {WORKOUT_TAGS.map((tag) => (
                <TagChip
                  key={tag}
                  label={tag}
                  active={tags.includes(tag)}
                  onPress={() => toggleTag(tag)}
                />
              ))}
            </View>
          </View>

          {activeWorkout.exercises.length === 0 ? (
            <EmptyState
              title="No exercises yet"
              description="Add an exercise to start logging sets"
              icon={
                <Ionicons name="barbell-outline" size={48} color={colors.text.muted} />
              }
              action={
                <Button
                  title="Add Exercise"
                  onPress={handleAddExercise}
                  icon={<Ionicons name="add" size={18} color={colors.bg.primary} />}
                />
              }
            />
          ) : (
            activeWorkout.exercises.map((exercise) => (
              <ExerciseCard
                key={exercise.id}
                exercise={exercise}
                onAddSet={() => handleAddSet(exercise.id)}
                onUpdateSet={handleUpdateSet}
                onDeleteSet={handleDeleteSet}
                onCompleteSet={(setId, weight, reps) =>
                  handleCompleteSet(
                    setId,
                    weight,
                    reps,
                    exercise.exerciseId,
                    exercise.exerciseName
                  )
                }
                onRemoveExercise={() =>
                  handleRemoveExercise(exercise.id, exercise.exerciseName)
                }
                onShowHistory={() =>
                  router.push(`/exercise/${exercise.exerciseId}` as any)
                }
                recentPRSetIds={recentPRSetIds}
                onUpdateNotes={(value) => updateExerciseNotes(exercise.id, value)}
              />
            ))
          )}

          {activeWorkout.exercises.length > 0 && (
            <Button
              title="Add Exercise"
              variant="secondary"
              onPress={handleAddExercise}
              size={gymModeEnabled ? 'lg' : 'md'}
              fullWidth
              icon={<Ionicons name="add" size={20} color={colors.text.primary} />}
              style={styles.addButton}
            />
          )}

          <View style={styles.notesSection}>
            <Text style={styles.sectionLabel}>Workout Notes</Text>
            <TextInput
              style={styles.notesInput}
              value={notes}
              onChangeText={setNotes}
              placeholder="Add notes for this workout..."
              placeholderTextColor={colors.text.muted}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
              onBlur={() => void updateWorkoutNotes(notes.trim() ? notes.trim() : null)}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg.primary,
  },
  keyboardView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
    backgroundColor: colors.bg.secondary,
  },
  headerTitle: {
    flex: 1,
    fontSize: fontSize.lg,
    fontWeight: '600',
    color: colors.text.primary,
    textAlign: 'center',
    marginHorizontal: spacing.md,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
  },
  tagsSection: {
    marginBottom: spacing.md,
  },
  sectionLabel: {
    fontSize: fontSize.sm,
    fontWeight: '600',
    color: colors.text.secondary,
    marginBottom: spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  addButton: {
    marginTop: spacing.md,
  },
  notesSection: {
    marginTop: spacing.lg,
  },
  notesInput: {
    backgroundColor: colors.bg.secondary,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minHeight: 80,
    fontSize: fontSize.base,
    color: colors.text.primary,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: fontSize.base,
    color: colors.text.secondary,
  },
});
