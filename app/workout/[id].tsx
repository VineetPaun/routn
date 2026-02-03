import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  Pressable,
  Alert,
  KeyboardAvoidingView,
  Platform,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { Button, ExerciseThumbnail } from '@/components/ui';
import { ExerciseCard, RestTimer, WorkoutHeader } from '@/components/workout';
import { colors, fontSize, spacing, borderRadius } from '@/constants/theme';
import { MUSCLE_GROUPS, MUSCLE_GROUP_LABELS } from '@/constants/muscles';
import {
  useWorkoutStore,
  useActiveWorkout,
  useUIStore,
  useSettingsStore,
  useRecentPRs,
} from '@/store';
import type { Exercise, MuscleGroup, SetData, Equipment } from '@/types';
import { EQUIPMENT_LABELS } from '@/types';
import * as db from '@/db';

export default function ActiveWorkoutScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const activeWorkout = useActiveWorkout();
  const recentPRs = useRecentPRs();
  const {
    resumeWorkout,
    removeExercise,
    addExercise,
    addSet,
    updateSet,
    deleteSet,
    completeSet,
    updateExerciseNotes,
    updateWorkoutNotes,
    completeWorkout,
    discardWorkout,
    clearRecentPRs,
  } = useWorkoutStore();
  const { startRestTimer, showAchievement } = useUIStore();
  const { restTimerEnabled, restTimerDuration, autoStartRestTimer, gymModeEnabled } =
    useSettingsStore();
  const [duration, setDuration] = useState(0);
  const [notes, setNotes] = useState('');
  const [libraryExercises, setLibraryExercises] = useState<Exercise[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleGroup | 'all' | 'favorites'>(
    'all'
  );
  const [selectedEquipment, setSelectedEquipment] = useState<Equipment | 'all'>('all');
  const [isLibraryLoading, setIsLibraryLoading] = useState(false);

  const equipmentOptions: Equipment[] = [
    'barbell',
    'dumbbell',
    'cable',
    'machine',
    'smith_machine',
    'ez_bar',
    'kettlebell',
    'bodyweight',
    'resistance_band',
    'other',
  ];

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

  const loadLibraryExercises = useCallback(async () => {
    setIsLibraryLoading(true);
    try {
      const allExercises = await db.getAllExercises();
      setLibraryExercises(allExercises);
    } finally {
      setIsLibraryLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLibraryExercises();
  }, [loadLibraryExercises]);

  const filteredLibraryExercises = useMemo(() => {
    let filtered = [...libraryExercises];

    if (selectedMuscle === 'favorites') {
      filtered = filtered.filter((exercise) => exercise.isFavorite);
    } else if (selectedMuscle !== 'all') {
      filtered = filtered.filter((exercise) => exercise.muscleGroup === selectedMuscle);
    }

    if (selectedEquipment !== 'all') {
      filtered = filtered.filter((exercise) => exercise.equipment === selectedEquipment);
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((exercise) => exercise.name.toLowerCase().includes(query));
    }

    filtered.sort((a, b) => {
      if (a.isFavorite && !b.isFavorite) return -1;
      if (!a.isFavorite && b.isFavorite) return 1;
      return a.name.localeCompare(b.name);
    });

    return filtered;
  }, [libraryExercises, searchQuery, selectedMuscle, selectedEquipment]);

  const handleAddExercise = () => {
    router.push('/exercise/picker' as any);
  };

  const handleAddExerciseFromLibrary = useCallback(
    async (exercise: Exercise) => {
      await addExercise(exercise.id, exercise.name, exercise.muscleGroup);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    },
    [addExercise]
  );

  const handleCreateExercise = () => {
    router.push('/exercise/create' as any);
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

  const renderLibraryExercise = useCallback(
    ({ item }: { item: Exercise }) => (
      <Pressable
        style={({ pressed }) => [
          styles.libraryRow,
          pressed && styles.libraryRowPressed,
        ]}
        onPress={() => handleAddExerciseFromLibrary(item)}
      >
        <ExerciseThumbnail muscleGroup={item.muscleGroup} equipment={item.equipment} size={34} />
        <View style={styles.libraryInfo}>
          <Text style={styles.libraryName}>{item.name}</Text>
          <Text style={styles.libraryMeta}>
            {MUSCLE_GROUP_LABELS[item.muscleGroup]}
            {item.equipment && ` • ${EQUIPMENT_LABELS[item.equipment]}`}
            {item.isCustom ? ' • Custom' : ''}
          </Text>
        </View>
        <View style={styles.libraryAction}>
          <Ionicons name="add" size={18} color={colors.text.primary} />
          <Text style={styles.libraryActionText}>Add</Text>
        </View>
      </Pressable>
    ),
    [handleAddExerciseFromLibrary]
  );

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

        {activeWorkout.exercises.length === 0 ? (
          <FlatList
            data={filteredLibraryExercises}
            keyExtractor={(item) => item.id}
            renderItem={renderLibraryExercise}
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            ListHeaderComponent={
              <View style={styles.libraryHeader}>
                <View style={styles.libraryHeaderRow}>
                  <Text style={styles.libraryTitle}>Exercise Library</Text>
                  <Button
                    title="New"
                    variant="secondary"
                    size="sm"
                    onPress={handleCreateExercise}
                  />
                </View>
                <View style={styles.searchContainer}>
                  <Ionicons
                    name="search"
                    size={18}
                    color={colors.text.muted}
                    style={styles.searchIcon}
                  />
                  <TextInput
                    style={styles.searchInput}
                    placeholder="Search exercises..."
                    placeholderTextColor={colors.text.muted}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  {searchQuery.length > 0 && (
                    <Pressable onPress={() => setSearchQuery('')}>
                      <Ionicons name="close-circle" size={18} color={colors.text.muted} />
                    </Pressable>
                  )}
                </View>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.filterContainer}
                >
                  <Pressable
                    style={[
                      styles.filterChip,
                      selectedEquipment === 'all' && styles.filterChipActive,
                    ]}
                    onPress={() => setSelectedEquipment('all')}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        selectedEquipment === 'all' && styles.filterChipTextActive,
                      ]}
                    >
                      All Equipment
                    </Text>
                  </Pressable>
                  {equipmentOptions.map((equipment) => (
                    <Pressable
                      key={equipment}
                      style={[
                        styles.filterChip,
                        selectedEquipment === equipment && styles.filterChipActive,
                      ]}
                      onPress={() => setSelectedEquipment(equipment)}
                    >
                      <Text
                        style={[
                          styles.filterChipText,
                          selectedEquipment === equipment && styles.filterChipTextActive,
                        ]}
                      >
                        {EQUIPMENT_LABELS[equipment]}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.filterContainer}
                >
                  <Pressable
                    style={[
                      styles.filterChip,
                      selectedMuscle === 'all' && styles.filterChipActive,
                    ]}
                    onPress={() => setSelectedMuscle('all')}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        selectedMuscle === 'all' && styles.filterChipTextActive,
                      ]}
                    >
                      All ({libraryExercises.length})
                    </Text>
                  </Pressable>
                  <Pressable
                    style={[
                      styles.filterChip,
                      selectedMuscle === 'favorites' && styles.filterChipActive,
                    ]}
                    onPress={() => setSelectedMuscle('favorites')}
                  >
                    <Ionicons
                      name="star"
                      size={14}
                      color={
                        selectedMuscle === 'favorites'
                          ? colors.bg.primary
                          : colors.text.secondary
                      }
                      style={{ marginRight: 4 }}
                    />
                    <Text
                      style={[
                        styles.filterChipText,
                        selectedMuscle === 'favorites' && styles.filterChipTextActive,
                      ]}
                    >
                      Favorites
                    </Text>
                  </Pressable>
                  {MUSCLE_GROUPS.map((muscle) => (
                    <Pressable
                      key={muscle}
                      style={[
                        styles.filterChip,
                        selectedMuscle === muscle && styles.filterChipActive,
                      ]}
                      onPress={() => setSelectedMuscle(muscle)}
                    >
                      <Text
                        style={[
                          styles.filterChipText,
                          selectedMuscle === muscle && styles.filterChipTextActive,
                        ]}
                      >
                        {MUSCLE_GROUP_LABELS[muscle]}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            }
            ListEmptyComponent={
              <View style={styles.libraryEmpty}>
                {isLibraryLoading ? (
                  <>
                    <ActivityIndicator size="small" color={colors.text.secondary} />
                    <Text style={styles.libraryEmptyText}>Loading exercises...</Text>
                  </>
                ) : (
                  <>
                    <Text style={styles.libraryEmptyText}>No exercises found</Text>
                    <Text style={styles.libraryEmptySubtext}>
                      Try a different search or filter.
                    </Text>
                    {searchQuery.length > 0 && (
                      <Button
                        title="Clear Search"
                        variant="secondary"
                        size="sm"
                        onPress={() => setSearchQuery('')}
                        style={styles.libraryEmptyButton}
                      />
                    )}
                  </>
                )}
              </View>
            }
            ListFooterComponent={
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
            }
          />
        ) : (
          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            {activeWorkout.exercises.map((exercise) => (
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
            ))}

            <Button
              title="Add Exercise"
              variant="secondary"
              onPress={handleAddExercise}
              size={gymModeEnabled ? 'lg' : 'md'}
              fullWidth
              icon={<Ionicons name="add" size={20} color={colors.text.primary} />}
              style={styles.addButton}
            />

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
        )}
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
  libraryHeader: {
    marginBottom: spacing.md,
  },
  libraryHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  libraryTitle: {
    fontSize: fontSize.lg,
    fontWeight: '600',
    color: colors.text.primary,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg.secondary,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.sm,
  },
  searchIcon: {
    marginRight: spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: fontSize.base,
    color: colors.text.primary,
  },
  filterContainer: {
    paddingBottom: spacing.xs,
    gap: spacing.sm,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    backgroundColor: colors.bg.tertiary,
  },
  filterChipActive: {
    backgroundColor: colors.text.primary,
  },
  filterChipText: {
    fontSize: fontSize.sm,
    color: colors.text.secondary,
    fontWeight: '500',
  },
  filterChipTextActive: {
    color: colors.bg.primary,
  },
  libraryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
    backgroundColor: colors.bg.secondary,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    marginBottom: spacing.sm,
  },
  libraryRowPressed: {
    backgroundColor: colors.bg.tertiary,
  },
  libraryIcon: {
    width: 32,
    height: 32,
    borderRadius: borderRadius.full,
    backgroundColor: colors.bg.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  libraryInfo: {
    flex: 1,
  },
  libraryName: {
    fontSize: fontSize.base,
    fontWeight: '500',
    color: colors.text.primary,
  },
  libraryMeta: {
    fontSize: fontSize.xs,
    color: colors.text.muted,
    marginTop: 2,
  },
  libraryAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    backgroundColor: colors.bg.elevated,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  libraryActionText: {
    fontSize: fontSize.xs,
    fontWeight: '600',
    color: colors.text.primary,
  },
  libraryEmpty: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
    gap: spacing.xs,
  },
  libraryEmptyText: {
    fontSize: fontSize.sm,
    color: colors.text.secondary,
    marginTop: spacing.xs,
    textAlign: 'center',
  },
  libraryEmptySubtext: {
    fontSize: fontSize.xs,
    color: colors.text.muted,
    textAlign: 'center',
  },
  libraryEmptyButton: {
    marginTop: spacing.sm,
  },
  sectionLabel: {
    fontSize: fontSize.sm,
    fontWeight: '600',
    color: colors.text.secondary,
    marginBottom: spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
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
