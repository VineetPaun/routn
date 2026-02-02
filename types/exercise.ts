export type MuscleGroup =
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'core'
  | 'quads'
  | 'hamstrings'
  | 'glutes'
  | 'calves'
  | 'full_body'
  | 'cardio';

export type ExerciseCategory = 'compound' | 'isolation' | 'cardio' | 'bodyweight';

export type Equipment =
  | 'barbell'
  | 'dumbbell'
  | 'cable'
  | 'machine'
  | 'bodyweight'
  | 'kettlebell'
  | 'ez_bar'
  | 'smith_machine'
  | 'resistance_band'
  | 'other';

export interface Exercise {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  secondaryMuscles: MuscleGroup[];
  category: ExerciseCategory;
  equipment: Equipment | null;
  isCustom: boolean;
  isFavorite: boolean;
  notes: string | null;
  createdAt: number;
  updatedAt: number;
}

export interface ExerciseDB {
  id: string;
  name: string;
  muscle_group: string;
  secondary_muscles: string | null;
  category: string;
  equipment: string | null;
  is_custom: number;
  is_favorite: number;
  notes: string | null;
  created_at: number;
  updated_at: number;
}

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

export const EQUIPMENT_LABELS: Record<Equipment, string> = {
  barbell: 'Barbell',
  dumbbell: 'Dumbbell',
  cable: 'Cable',
  machine: 'Machine',
  bodyweight: 'Bodyweight',
  kettlebell: 'Kettlebell',
  ez_bar: 'EZ Bar',
  smith_machine: 'Smith Machine',
  resistance_band: 'Resistance Band',
  other: 'Other',
};
