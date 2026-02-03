import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter, Stack } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Button, Card } from '@/components/ui';
import { colors, fontSize, spacing, borderRadius } from '@/constants/theme';
import * as db from '@/db';
import type { MuscleGroup, ExerciseCategory, Equipment } from '@/types';
import { MUSCLE_GROUP_LABELS, EQUIPMENT_LABELS } from '@/types/exercise';

const MUSCLE_GROUPS: MuscleGroup[] = [
  'chest', 'back', 'shoulders', 'biceps', 'triceps', 'forearms',
  'core', 'quads', 'hamstrings', 'glutes', 'calves', 'full_body', 'cardio',
];

const CATEGORIES: { value: ExerciseCategory; label: string }[] = [
  { value: 'compound', label: 'Compound' },
  { value: 'isolation', label: 'Isolation' },
  { value: 'bodyweight', label: 'Bodyweight' },
  { value: 'cardio', label: 'Cardio' },
];

const EQUIPMENT_OPTIONS: (Equipment | null)[] = [
  null, 'barbell', 'dumbbell', 'cable', 'machine', 'bodyweight',
  'kettlebell', 'ez_bar', 'smith_machine', 'resistance_band', 'other',
];

export default function CreateExerciseScreen() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [muscleGroup, setMuscleGroup] = useState<MuscleGroup>('chest');
  const [secondaryMuscles, setSecondaryMuscles] = useState<MuscleGroup[]>([]);
  const [category, setCategory] = useState<ExerciseCategory>('compound');
  const [equipment, setEquipment] = useState<Equipment | null>(null);
  const [notes, setNotes] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const toggleSecondaryMuscle = (muscle: MuscleGroup) => {
    if (muscle === muscleGroup) return; // Can't be same as primary
    
    setSecondaryMuscles((prev) =>
      prev.includes(muscle)
        ? prev.filter((m) => m !== muscle)
        : [...prev, muscle]
    );
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter an exercise name');
      return;
    }

    setIsSaving(true);
    try {
      const newExercise = await db.createExercise({
        name: name.trim(),
        muscleGroup,
        secondaryMuscles,
        category,
        equipment,
        isFavorite: false,
        notes: notes.trim() || null,
      });

      router.back();
      // Optionally navigate to the new exercise
      // router.replace(`/exercise/${newExercise.id}`);
    } catch (error) {
      console.error('Failed to create exercise:', error);
      Alert.alert('Error', 'Failed to create exercise. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Stack.Screen options={{ headerShown: false }} />
      
      {/* Header */}
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="close" size={24} color={colors.text.primary} />
        </Pressable>
        <Text style={styles.title}>Create Exercise</Text>
        <View style={styles.headerSpacer} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.content}>
          {/* Exercise Name */}
          <View style={styles.section}>
            <Text style={styles.label}>Exercise Name *</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="e.g., Incline Dumbbell Curl"
              placeholderTextColor={colors.text.muted}
              autoCapitalize="words"
              autoCorrect={false}
            />
          </View>

          {/* Primary Muscle Group */}
          <View style={styles.section}>
            <Text style={styles.label}>Primary Muscle Group *</Text>
            <View style={styles.optionsGrid}>
              {MUSCLE_GROUPS.map((muscle) => (
                <Pressable
                  key={muscle}
                  style={[
                    styles.optionChip,
                    muscleGroup === muscle && styles.optionChipSelected,
                  ]}
                  onPress={() => {
                    setMuscleGroup(muscle);
                    // Remove from secondary if selected as primary
                    setSecondaryMuscles((prev) => prev.filter((m) => m !== muscle));
                  }}
                >
                  <Text
                    style={[
                      styles.optionChipText,
                      muscleGroup === muscle && styles.optionChipTextSelected,
                    ]}
                  >
                    {MUSCLE_GROUP_LABELS[muscle]}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          {/* Secondary Muscles */}
          <View style={styles.section}>
            <Text style={styles.label}>Secondary Muscles (Optional)</Text>
            <Text style={styles.hint}>Select muscles that assist in this exercise</Text>
            <View style={styles.optionsGrid}>
              {MUSCLE_GROUPS.filter((m) => m !== muscleGroup).map((muscle) => (
                <Pressable
                  key={muscle}
                  style={[
                    styles.optionChip,
                    secondaryMuscles.includes(muscle) && styles.optionChipSelectedSecondary,
                  ]}
                  onPress={() => toggleSecondaryMuscle(muscle)}
                >
                  <Text
                    style={[
                      styles.optionChipText,
                      secondaryMuscles.includes(muscle) && styles.optionChipTextSelectedSecondary,
                    ]}
                  >
                    {MUSCLE_GROUP_LABELS[muscle]}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          {/* Category */}
          <View style={styles.section}>
            <Text style={styles.label}>Category *</Text>
            <View style={styles.optionsRow}>
              {CATEGORIES.map((cat) => (
                <Pressable
                  key={cat.value}
                  style={[
                    styles.optionChip,
                    styles.optionChipWide,
                    category === cat.value && styles.optionChipSelected,
                  ]}
                  onPress={() => setCategory(cat.value)}
                >
                  <Text
                    style={[
                      styles.optionChipText,
                      category === cat.value && styles.optionChipTextSelected,
                    ]}
                  >
                    {cat.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          {/* Equipment */}
          <View style={styles.section}>
            <Text style={styles.label}>Equipment</Text>
            <View style={styles.optionsGrid}>
              {EQUIPMENT_OPTIONS.map((eq) => (
                <Pressable
                  key={eq ?? 'none'}
                  style={[
                    styles.optionChip,
                    equipment === eq && styles.optionChipSelected,
                  ]}
                  onPress={() => setEquipment(eq)}
                >
                  <Text
                    style={[
                      styles.optionChipText,
                      equipment === eq && styles.optionChipTextSelected,
                    ]}
                  >
                    {eq ? EQUIPMENT_LABELS[eq] : 'None'}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          {/* Notes */}
          <View style={styles.section}>
            <Text style={styles.label}>Notes (Optional)</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={notes}
              onChangeText={setNotes}
              placeholder="Any tips or cues for this exercise..."
              placeholderTextColor={colors.text.muted}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
          </View>

          {/* Save Button */}
          <Button
            title="Create Exercise"
            onPress={handleSave}
            size="lg"
            fullWidth
            loading={isSaving}
            disabled={!name.trim()}
          />

          <View style={styles.bottomSpacer} />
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  title: {
    fontSize: fontSize.lg,
    fontWeight: '600',
    color: colors.text.primary,
  },
  headerSpacer: {
    width: 40,
  },
  keyboardView: {
    flex: 1,
  },
  content: {
    padding: spacing.md,
  },
  section: {
    marginBottom: spacing.lg,
  },
  label: {
    fontSize: fontSize.base,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  hint: {
    fontSize: fontSize.sm,
    color: colors.text.secondary,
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
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  optionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  optionChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    backgroundColor: colors.bg.secondary,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
  optionChipWide: {
    minWidth: 80,
    alignItems: 'center',
  },
  optionChipSelected: {
    backgroundColor: colors.text.primary,
    borderColor: colors.text.primary,
  },
  optionChipSelectedSecondary: {
    backgroundColor: colors.bg.tertiary,
    borderColor: colors.accent.blue,
  },
  optionChipText: {
    fontSize: fontSize.sm,
    fontWeight: '500',
    color: colors.text.secondary,
  },
  optionChipTextSelected: {
    color: colors.bg.primary,
  },
  optionChipTextSelectedSecondary: {
    color: colors.accent.blue,
  },
  bottomSpacer: {
    height: spacing.xl,
  },
});
