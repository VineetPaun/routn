import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  Pressable,
  ScrollView,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { colors, fontSize, spacing, borderRadius } from '@/constants/theme';
import { MUSCLE_GROUPS, MUSCLE_GROUP_LABELS } from '@/constants/muscles';
import { useWorkoutStore } from '@/store';
import * as db from '@/db';
import type { Exercise, MuscleGroup, Equipment } from '@/types';
import { EQUIPMENT_LABELS } from '@/types';
import { ExerciseThumbnail } from '@/components/ui';

export default function ExercisePickerScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ routineId?: string; mode?: string }>();
  const { addExercise } = useWorkoutStore();
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [filteredExercises, setFilteredExercises] = useState<Exercise[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleGroup | 'all' | 'favorites'>(
    'all'
  );
  const [selectedEquipment, setSelectedEquipment] = useState<Equipment | 'all'>('all');
  const [isLoading, setIsLoading] = useState(true);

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

  const loadExercises = useCallback(async () => {
    setIsLoading(true);
    const allExercises = await db.getAllExercises();
    setExercises(allExercises);
    setIsLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadExercises();
    }, [loadExercises])
  );

  const filterExercises = useCallback(() => {
    let filtered = [...exercises];

    // Filter by muscle group
    if (selectedMuscle === 'favorites') {
      filtered = filtered.filter((e) => e.isFavorite);
    } else if (selectedMuscle !== 'all') {
      filtered = filtered.filter((e) => e.muscleGroup === selectedMuscle);
    }

    if (selectedEquipment !== 'all') {
      filtered = filtered.filter((e) => e.equipment === selectedEquipment);
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((e) => e.name.toLowerCase().includes(query));
    }

    // Sort: favorites first, then alphabetically
    filtered.sort((a, b) => {
      if (a.isFavorite && !b.isFavorite) return -1;
      if (!a.isFavorite && b.isFavorite) return 1;
      return a.name.localeCompare(b.name);
    });

    setFilteredExercises(filtered);
  }, [exercises, searchQuery, selectedMuscle, selectedEquipment]);

  useEffect(() => {
    filterExercises();
  }, [filterExercises]);

  const handleSelectExercise = async (exercise: Exercise) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (params.mode === 'routine' && params.routineId) {
      await db.addExerciseToRoutine(params.routineId, exercise.id);
    } else {
      await addExercise(exercise.id, exercise.name, exercise.muscleGroup);
    }
    router.back();
  };

  const handleToggleFavorite = async (exerciseId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await db.toggleFavorite(exerciseId);
    
    // Update local state
    setExercises((prev) =>
      prev.map((e) =>
        e.id === exerciseId ? { ...e, isFavorite: !e.isFavorite } : e
      )
    );
  };

  const handleCreateExercise = () => {
    router.push('/exercise/create' as any);
  };

  const renderExerciseItem = ({ item }: { item: Exercise }) => (
    <Pressable
      style={({ pressed }) => [styles.exerciseItem, pressed && styles.exerciseItemPressed]}
      onPress={() => handleSelectExercise(item)}
    >
      <ExerciseThumbnail muscleGroup={item.muscleGroup} equipment={item.equipment} />
      <View style={styles.exerciseInfo}>
        <Text style={styles.exerciseName}>{item.name}</Text>
        <Text style={styles.exerciseMuscle}>
          {MUSCLE_GROUP_LABELS[item.muscleGroup]}
          {item.equipment && ` • ${EQUIPMENT_LABELS[item.equipment]}`}
        </Text>
      </View>
      <Pressable
        onPress={(event) => {
          event.stopPropagation();
          handleToggleFavorite(item.id);
        }}
        hitSlop={12}
        style={styles.favoriteButton}
      >
        <Ionicons
          name={item.isFavorite ? 'star' : 'star-outline'}
          size={20}
          color={item.isFavorite ? colors.accent.amber : colors.text.muted}
        />
      </Pressable>
    </Pressable>
  );

  const renderEquipmentFilter = () => (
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
  );

  const renderMuscleFilter = () => (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.filterContainer}
    >
      <Pressable
        style={[styles.filterChip, selectedMuscle === 'all' && styles.filterChipActive]}
        onPress={() => setSelectedMuscle('all')}
      >
        <Text
          style={[
            styles.filterChipText,
            selectedMuscle === 'all' && styles.filterChipTextActive,
          ]}
        >
          All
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
          color={selectedMuscle === 'favorites' ? colors.bg.primary : colors.text.secondary}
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
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <Ionicons name="close" size={28} color={colors.text.secondary} />
        </Pressable>
        <Text style={styles.headerTitle}>Add Exercise</Text>
        <Pressable onPress={handleCreateExercise} hitSlop={8}>
          <Ionicons name="add" size={28} color={colors.text.primary} />
        </Pressable>
      </View>

      <View style={styles.searchContainer}>
        <Ionicons
          name="search"
          size={20}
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
            <Ionicons name="close-circle" size={20} color={colors.text.muted} />
          </Pressable>
        )}
      </View>

      {renderEquipmentFilter()}
      {renderMuscleFilter()}

      <FlatList
        data={filteredExercises}
        keyExtractor={(item) => item.id}
        renderItem={renderExerciseItem}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>
              {isLoading ? 'Loading exercises...' : 'No exercises found'}
            </Text>
            {!isLoading && searchQuery && (
              <Pressable style={styles.createButton} onPress={handleCreateExercise}>
                <Text style={styles.createButtonText}>{`Create "${searchQuery}"`}</Text>
              </Pressable>
            )}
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  headerTitle: {
    fontSize: fontSize.lg,
    fontWeight: '600',
    color: colors.text.primary,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg.tertiary,
    borderRadius: borderRadius.md,
    marginHorizontal: spacing.md,
    marginVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    height: 44,
  },
  searchIcon: {
    marginRight: spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: fontSize.base,
    color: colors.text.primary,
    height: '100%',
  },
  filterContainer: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg.tertiary,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    marginRight: spacing.sm,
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
  listContent: {
    paddingBottom: spacing.xl,
  },
  exerciseItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.bg.primary,
  },
  exerciseItemPressed: {
    backgroundColor: colors.bg.secondary,
  },
  exerciseIcon: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.full,
    backgroundColor: colors.bg.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  exerciseIconText: {
    fontSize: fontSize.base,
  },
  exerciseInfo: {
    flex: 1,
  },
  exerciseName: {
    fontSize: fontSize.base,
    fontWeight: '500',
    color: colors.text.primary,
    marginBottom: 2,
  },
  exerciseMuscle: {
    fontSize: fontSize.sm,
    color: colors.text.secondary,
  },
  favoriteButton: {
    padding: spacing.sm,
  },
  separator: {
    height: 1,
    backgroundColor: colors.border.subtle,
    marginLeft: spacing.md,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  emptyText: {
    fontSize: fontSize.base,
    color: colors.text.secondary,
  },
  createButton: {
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.bg.secondary,
    borderRadius: borderRadius.md,
  },
  createButtonText: {
    fontSize: fontSize.sm,
    color: colors.accent.blue,
    fontWeight: '500',
  },
});
