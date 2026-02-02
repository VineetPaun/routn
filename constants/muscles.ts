import type { MuscleGroup } from '@/types';

export const MUSCLE_GROUPS: MuscleGroup[] = [
  'chest',
  'back',
  'shoulders',
  'biceps',
  'triceps',
  'forearms',
  'core',
  'quads',
  'hamstrings',
  'glutes',
  'calves',
  'full_body',
  'cardio',
];

export const MUSCLE_GROUP_LABELS: Record<MuscleGroup, string> = {
  chest: 'Chest',
  back: 'Back',
  shoulders: 'Shoulders',
  biceps: 'Biceps',
  triceps: 'Triceps',
  forearms: 'Forearms',
  core: 'Core',
  quads: 'Quads',
  hamstrings: 'Hamstrings',
  glutes: 'Glutes',
  calves: 'Calves',
  full_body: 'Full Body',
  cardio: 'Cardio',
};

export const MUSCLE_GROUP_ICONS: Record<MuscleGroup, string> = {
  chest: '💪',
  back: '🔙',
  shoulders: '🏋️',
  biceps: '💪',
  triceps: '💪',
  forearms: '✊',
  core: '🎯',
  quads: '🦵',
  hamstrings: '🦵',
  glutes: '🍑',
  calves: '🦶',
  full_body: '🏃',
  cardio: '❤️',
};

// Group muscle groups for display
export const MUSCLE_GROUP_CATEGORIES = {
  push: ['chest', 'shoulders', 'triceps'] as MuscleGroup[],
  pull: ['back', 'biceps', 'forearms'] as MuscleGroup[],
  legs: ['quads', 'hamstrings', 'glutes', 'calves'] as MuscleGroup[],
  other: ['core', 'full_body', 'cardio'] as MuscleGroup[],
};
