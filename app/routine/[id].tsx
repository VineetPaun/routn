import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  Alert,
  TextInput,
} from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';
import DraggableFlatList, { RenderItemParams } from 'react-native-draggable-flatlist';
import { useFocusEffect } from '@react-navigation/native';
import { Card, Button, Badge, SwipeableRow } from '@/components/ui';
import { colors, fontSize, spacing, borderRadius } from '@/constants/theme';
import { useSettingsStore, useWorkoutStore } from '@/store';
import * as db from '@/db';
import type { Routine, RoutineExercise } from '@/types';
import { MUSCLE_GROUP_LABELS } from '@/constants/muscles';

export default function RoutineDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const units = useSettingsStore((state) => state.units);
  const startWorkout = useWorkoutStore((state) => state.startWorkout);
  const reduceMotion = useReducedMotion();

  const [routine, setRoutine] = useState<Routine | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editedName, setEditedName] = useState('');
  const [editedDescription, setEditedDescription] = useState('');

  const loadRoutine = useCallback(async () => {
    if (!id) return;
    try {
      const data = await db.getRoutineById(id);
      setRoutine(data);
      if (data) {
        setEditedName(data.name);
        setEditedDescription(data.description || '');
      }
    } catch (error) {
      console.error('Failed to load routine:', error);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadRoutine();
  }, [loadRoutine]);

  useFocusEffect(
    useCallback(() => {
      loadRoutine();
    }, [loadRoutine])
  );

  const formatWeight = (weight: number | null) => {
    if (weight === null) return '';
    if (units === 'lbs') {
      return `${Math.round(weight * 2.205)} lbs`;
    }
    return `${weight} kg`;
  };

  const handleStartWorkout = async () => {
    if (!routine) return;

    try {
      const workoutId = await startWorkout(routine.id, routine.name);
      router.push(`/workout/${workoutId}`);
    } catch (error) {
      console.error('Failed to start workout:', error);
      Alert.alert('Error', 'Failed to start workout');
    }
  };

  const handleSaveEdit = async () => {
    if (!id || !editedName.trim()) return;

    try {
      await db.updateRoutine(id, {
        name: editedName.trim(),
        description: editedDescription.trim() || null,
      });
      setIsEditing(false);
      loadRoutine();
    } catch (error) {
      console.error('Failed to update routine:', error);
      Alert.alert('Error', 'Failed to save changes');
    }
  };

  const handleRemoveExercise = async (routineExerciseId: string) => {
    try {
      await db.removeExerciseFromRoutine(routineExerciseId);
      loadRoutine();
    } catch (error) {
      console.error('Failed to remove exercise:', error);
      Alert.alert('Error', 'Failed to remove exercise');
    }
  };

  const handleReorder = async (data: RoutineExercise[]) => {
    if (!routine) return;
    const newOrder = data.map((item) => item.id);
    setRoutine({ ...routine, exercises: data, exerciseOrder: newOrder });
    try {
      await db.reorderRoutineExercises(routine.id, newOrder);
    } catch (error) {
      console.error('Failed to reorder routine:', error);
    }
  };

  const handleAddExercise = () => {
    router.push({
      pathname: '/exercise/picker',
      params: { routineId: id, mode: 'routine' },
    });
  };

  const handleDuplicate = async () => {
    if (!routine) return;

    Alert.prompt(
      'Duplicate Routine',
      'Enter a name for the copy:',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Duplicate',
          onPress: async (name?: string) => {
            if (!name?.trim()) return;
            try {
              const newId = await db.duplicateRoutine(routine.id, name.trim());
              router.replace(`/routine/${newId}` as any);
            } catch (error) {
              console.error('Failed to duplicate routine:', error);
              Alert.alert('Error', 'Failed to duplicate routine');
            }
          },
        },
      ],
      'plain-text',
      `${routine.name} (Copy)`
    );
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Routine',
      'Are you sure you want to delete this routine? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await db.deleteRoutine(id!);
              router.back();
            } catch (error) {
              console.error('Failed to delete routine:', error);
              Alert.alert('Error', 'Failed to delete routine');
            }
          },
        },
      ]
    );
  };

  const renderRoutineItem = ({ item, drag, isActive }: RenderItemParams<RoutineExercise>) => (
    <Animated.View entering={reduceMotion ? undefined : FadeInDown.delay(50)}>
      <SwipeableRow onDelete={() => handleRemoveExercise(item.id)} enabled={!isActive}>
        <Card style={styles.exerciseCard}>
          <View style={styles.exerciseHeader}>
            <Text style={styles.exerciseName}>{item.exerciseName}</Text>
            <View style={styles.exerciseHeaderActions}>
              <Badge
                label={
                  item.muscleGroup
                    ? MUSCLE_GROUP_LABELS[item.muscleGroup as keyof typeof MUSCLE_GROUP_LABELS]
                    : ''
                }
                variant="default"
                size="sm"
              />
              <Pressable
                onLongPress={drag}
                delayLongPress={150}
                style={styles.dragHandle}
                hitSlop={8}
              >
                <Ionicons name="reorder-three" size={20} color={colors.text.muted} />
              </Pressable>
            </View>
          </View>
          <View style={styles.exerciseDetails}>
            <Text style={styles.exerciseDefaults}>
              {item.defaultSets} sets
              {item.defaultReps && ` × ${item.defaultReps} reps`}
              {item.defaultWeight && ` @ ${formatWeight(item.defaultWeight)}`}
            </Text>
          </View>
        </Card>
      </SwipeableRow>
    </Animated.View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.text.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (!routine) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Routine not found</Text>
          <Button title="Go Back" onPress={() => router.back()} variant="secondary" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* Header */}
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color={colors.text.primary} />
        </Pressable>
        <View style={styles.headerTitle}>
          <Text style={styles.title} numberOfLines={1}>
            {isEditing ? 'Edit Routine' : routine.name}
          </Text>
        </View>
        <Pressable
          style={styles.menuButton}
          onPress={() => setIsEditing(!isEditing)}
        >
          <Ionicons
            name={isEditing ? 'checkmark' : 'pencil-outline'}
            size={22}
            color={colors.text.primary}
          />
        </Pressable>
      </View>

      <DraggableFlatList
        data={routine.exercises}
        keyExtractor={(item) => item.id}
        renderItem={renderRoutineItem}
        onDragEnd={({ data }) => handleReorder(data)}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View>
            {isEditing ? (
              <>
                <View style={styles.section}>
                  <Text style={styles.label}>Routine Name</Text>
                  <TextInput
                    style={styles.input}
                    value={editedName}
                    onChangeText={setEditedName}
                    placeholder="Routine name"
                    placeholderTextColor={colors.text.muted}
                  />
                </View>
                <View style={styles.section}>
                  <Text style={styles.label}>Description (Optional)</Text>
                  <TextInput
                    style={[styles.input, styles.textArea]}
                    value={editedDescription}
                    onChangeText={setEditedDescription}
                    placeholder="Add a description..."
                    placeholderTextColor={colors.text.muted}
                    multiline
                    numberOfLines={3}
                    textAlignVertical="top"
                  />
                </View>
                <Button
                  title="Save Changes"
                  onPress={handleSaveEdit}
                  size="lg"
                  fullWidth
                  disabled={!editedName.trim()}
                />
              </>
            ) : (
              <>
                {routine.description && (
                  <Text style={styles.description}>{routine.description}</Text>
                )}

                <View style={styles.statsRow}>
                  <View style={styles.stat}>
                    <Text style={styles.statValue}>{routine.exercises.length}</Text>
                    <Text style={styles.statLabel}>Exercises</Text>
                  </View>
                  <View style={styles.stat}>
                    <Text style={styles.statValue}>
                      {routine.exercises.reduce((sum, e) => sum + e.defaultSets, 0)}
                    </Text>
                    <Text style={styles.statLabel}>Total Sets</Text>
                  </View>
                </View>

                <Button
                  title="Start Workout"
                  onPress={handleStartWorkout}
                  size="lg"
                  fullWidth
                  icon={<Ionicons name="play" size={20} color={colors.bg.primary} />}
                  disabled={routine.exercises.length === 0}
                />
              </>
            )}

            <Text style={styles.sectionTitle}>Exercises</Text>
          </View>
        }
        ListEmptyComponent={
          <Card style={styles.emptyCard}>
            <Ionicons name="barbell-outline" size={32} color={colors.text.muted} />
            <Text style={styles.emptyText}>No exercises yet</Text>
            <Text style={styles.emptySubtext}>Add exercises to build your routine</Text>
          </Card>
        }
        ListFooterComponent={
          <View>
            <Button
              title="Add Exercise"
              onPress={handleAddExercise}
              variant="secondary"
              fullWidth
              icon={<Ionicons name="add" size={20} color={colors.text.primary} />}
              style={styles.addButton}
            />

            {!isEditing && (
              <View style={styles.actions}>
                <Pressable style={styles.actionRow} onPress={handleDuplicate}>
                  <Ionicons name="copy-outline" size={20} color={colors.text.secondary} />
                  <Text style={styles.actionText}>Duplicate Routine</Text>
                </Pressable>
                <Pressable style={[styles.actionRow, styles.actionRowDanger]} onPress={handleDelete}>
                  <Ionicons name="trash-outline" size={20} color={colors.accent.red} />
                  <Text style={[styles.actionText, styles.actionTextDanger]}>Delete Routine</Text>
                </Pressable>
              </View>
            )}

            <View style={styles.bottomSpacer} />
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg.primary,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.md,
  },
  errorText: {
    fontSize: fontSize.lg,
    color: colors.text.secondary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    flex: 1,
    marginLeft: spacing.xs,
  },
  title: {
    fontSize: fontSize.xl,
    fontWeight: '700',
    color: colors.text.primary,
  },
  menuButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    padding: spacing.md,
  },
  description: {
    fontSize: fontSize.base,
    color: colors.text.secondary,
    marginBottom: spacing.md,
    lineHeight: 22,
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  stat: {
    flex: 1,
    backgroundColor: colors.bg.secondary,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    alignItems: 'center',
  },
  statValue: {
    fontSize: fontSize['2xl'],
    fontWeight: '700',
    color: colors.text.primary,
  },
  statLabel: {
    fontSize: fontSize.sm,
    color: colors.text.secondary,
    marginTop: 2,
  },
  section: {
    marginBottom: spacing.md,
  },
  label: {
    fontSize: fontSize.base,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  input: {
    backgroundColor: colors.bg.secondary,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    fontSize: fontSize.base,
    color: colors.text.primary,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  textArea: {
    minHeight: 80,
    paddingTop: spacing.md,
  },
  sectionTitle: {
    fontSize: fontSize.sm,
    fontWeight: '600',
    color: colors.text.secondary,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  emptyText: {
    fontSize: fontSize.base,
    color: colors.text.secondary,
    marginTop: spacing.sm,
  },
  emptySubtext: {
    fontSize: fontSize.sm,
    color: colors.text.muted,
    marginTop: 4,
  },
  exerciseCard: {
    marginBottom: spacing.sm,
  },
  exerciseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  exerciseHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  exerciseName: {
    fontSize: fontSize.base,
    fontWeight: '600',
    color: colors.text.primary,
    flex: 1,
    marginRight: spacing.sm,
  },
  dragHandle: {
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xs,
  },
  exerciseDetails: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  exerciseDefaults: {
    fontSize: fontSize.sm,
    color: colors.text.secondary,
  },
  addButton: {
    marginTop: spacing.sm,
  },
  actions: {
    marginTop: spacing.xl,
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
    paddingTop: spacing.lg,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  actionRowDanger: {
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
  },
  actionText: {
    fontSize: fontSize.base,
    color: colors.text.secondary,
  },
  actionTextDanger: {
    color: colors.accent.red,
  },
  bottomSpacer: {
    height: spacing.xl,
  },
});
