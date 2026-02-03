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
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { colors, fontSize, spacing, borderRadius } from '@/constants/theme';
import { MUSCLE_GROUPS, MUSCLE_GROUP_LABELS } from '@/constants/muscles';
import * as db from '@/db';
import type { Exercise, MuscleGroup } from '@/types';

export default function ExercisesScreen() {
  const router = useRouter();
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [filteredExercises, setFilteredExercises] = useState<Exercise[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleGroup | 'all' | 'favorites'>(
    'all'
  );

  const loadExercises = useCallback(async () => {
    const allExercises = await db.getAllExercises();
    setExercises(allExercises);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadExercises();
    }, [])
  );

  useEffect(() => {
    filterExercises();
  }, [exercises, searchQuery, selectedMuscle]);

  const filterExercises = useCallback(() => {
    let filtered = [...exercises];

    if (selectedMuscle === 'favorites') {
      filtered = filtered.filter((e) => e.isFavorite);
    } else if (selectedMuscle !== 'all') {
      filtered = filtered.filter((e) => e.muscleGroup === selectedMuscle);
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((e) => e.name.toLowerCase().includes(query));
    }

    filtered.sort((a, b) => {
      if (a.isFavorite && !b.isFavorite) return -1;
      if (!a.isFavorite && b.isFavorite) return 1;
      return a.name.localeCompare(b.name);
    });

    setFilteredExercises(filtered);
  }, [exercises, searchQuery, selectedMuscle]);

  const handleToggleFavorite = async (exerciseId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await db.toggleFavorite(exerciseId);
    setExercises((prev) =>
      prev.map((e) =>
        e.id === exerciseId ? { ...e, isFavorite: !e.isFavorite } : e
      )
    );
  };

  const renderExerciseItem = ({ item }: { item: Exercise }) => (
    <Pressable
      style={({ pressed }) => [styles.exerciseItem, pressed && styles.exerciseItemPressed]}
      onPress={() => router.push(`/exercise/${item.id}` as any)}
    >
      <View style={styles.exerciseInfo}>
        <Text style={styles.exerciseName}>{item.name}</Text>
        <Text style={styles.exerciseMuscle}>
          {MUSCLE_GROUP_LABELS[item.muscleGroup]}
          {item.isCustom && ' • Custom'}
        </Text>
      </View>
      <View style={styles.exerciseActions}>
        <Pressable
          onPress={() => handleToggleFavorite(item.id)}
          hitSlop={12}
          style={styles.favoriteButton}
        >
          <Ionicons
            name={item.isFavorite ? 'star' : 'star-outline'}
            size={20}
            color={item.isFavorite ? colors.accent.amber : colors.text.muted}
          />
        </Pressable>
        <Ionicons name="chevron-forward" size={20} color={colors.text.muted} />
      </View>
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Exercises</Text>
        <Pressable onPress={() => router.push('/exercise/create' as any)} hitSlop={8}>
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
            All ({exercises.length})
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

      <FlatList
        data={filteredExercises}
        keyExtractor={(item) => item.id}
        renderItem={renderExerciseItem}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No exercises found</Text>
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
    paddingVertical: spacing.md,
  },
  title: {
    fontSize: fontSize['3xl'],
    fontWeight: '700',
    color: colors.text.primary,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg.tertiary,
    borderRadius: borderRadius.md,
    marginHorizontal: spacing.md,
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
  },
  exerciseItemPressed: {
    backgroundColor: colors.bg.secondary,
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
  exerciseActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  favoriteButton: {
    padding: spacing.xs,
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
});
