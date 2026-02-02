export interface RoutineExercise {
  id: string;
  routineId: string;
  exerciseId: string;
  position: number;
  defaultSets: number;
  defaultReps: number | null;
  defaultWeight: number | null;
  notes: string | null;
  exerciseName?: string;
  muscleGroup?: string;
}

export interface RoutineExerciseDB {
  id: string;
  routine_id: string;
  exercise_id: string;
  position: number;
  default_sets: number;
  default_reps: number | null;
  default_weight: number | null;
  notes: string | null;
}

export interface Routine {
  id: string;
  name: string;
  description: string | null;
  exerciseOrder: string[];
  exercises: RoutineExercise[];
  createdAt: number;
  updatedAt: number;
}

export interface RoutineDB {
  id: string;
  name: string;
  description: string | null;
  exercise_order: string;
  created_at: number;
  updated_at: number;
}

export interface RoutineSummary {
  id: string;
  name: string;
  description: string | null;
  exerciseCount: number;
  lastUsedAt: number | null;
}
