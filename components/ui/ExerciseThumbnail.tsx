import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Equipment, MuscleGroup } from '@/types';
import { colors } from '@/constants/theme';

interface ExerciseThumbnailProps {
  muscleGroup: MuscleGroup;
  equipment?: Equipment | null;
  size?: number;
}

const MUSCLE_ICON_MAP: Record<MuscleGroup, keyof typeof Ionicons.glyphMap> = {
  chest: 'body-outline',
  back: 'body-outline',
  shoulders: 'body-outline',
  biceps: 'barbell-outline',
  triceps: 'barbell-outline',
  forearms: 'barbell-outline',
  core: 'fitness-outline',
  quads: 'walk-outline',
  hamstrings: 'walk-outline',
  glutes: 'walk-outline',
  calves: 'walk-outline',
  full_body: 'fitness-outline',
  cardio: 'heart-outline',
};

const EQUIPMENT_ICON_MAP: Partial<Record<Equipment, keyof typeof Ionicons.glyphMap>> = {
  barbell: 'barbell-outline',
  dumbbell: 'barbell-outline',
  cable: 'swap-vertical-outline',
  machine: 'hardware-chip-outline',
  smith_machine: 'construct-outline',
  ez_bar: 'barbell-outline',
  kettlebell: 'barbell-outline',
  bodyweight: 'body-outline',
  resistance_band: 'git-branch-outline',
  other: 'fitness-outline',
};

export function ExerciseThumbnail({
  muscleGroup,
  equipment,
  size = 36,
}: ExerciseThumbnailProps) {
  const iconName = equipment ? EQUIPMENT_ICON_MAP[equipment] : undefined;
  const fallback = MUSCLE_ICON_MAP[muscleGroup];
  const finalIcon = iconName ?? fallback;
  const iconSize = Math.round(size * 0.5);

  return (
    <View style={[styles.container, { width: size, height: size, borderRadius: size / 2 }]}>
      <Ionicons name={finalIcon} size={iconSize} color={colors.text.secondary} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg.tertiary,
    borderWidth: 1,
    borderColor: colors.border.subtle,
  },
});
