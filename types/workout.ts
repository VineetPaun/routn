export interface SetData {
  id: string;
  workoutExerciseId: string;
  setNumber: number;
  weight: number | null;
  reps: number | null;
  rpe: number | null;
  isWarmup: boolean;
  isPR: boolean;
  completedAt: number | null;
  notes: string | null;
}

export interface SetDB {
  id: string;
  workout_exercise_id: string;
  set_number: number;
  weight: number | null;
  reps: number | null;
  rpe: number | null;
  is_warmup: number;
  is_pr: number;
  completed_at: number | null;
  notes: string | null;
}

export interface WorkoutExercise {
  id: string;
  workoutId: string;
  exerciseId: string;
  position: number;
  notes: string | null;
  sets: SetData[];
}

export interface WorkoutExerciseDB {
  id: string;
  workout_id: string;
  exercise_id: string;
  position: number;
  notes: string | null;
}

export interface Workout {
  id: string;
  routineId: string | null;
  name: string | null;
  startedAt: number;
  completedAt: number | null;
  durationSeconds: number | null;
  notes: string | null;
  tags: string[];
  exercises: WorkoutExercise[];
}

export interface WorkoutDB {
  id: string;
  routine_id: string | null;
  name: string | null;
  started_at: number;
  completed_at: number | null;
  duration_seconds: number | null;
  notes: string | null;
  tags: string | null;
}

export interface WorkoutSummary {
  id: string;
  name: string | null;
  startedAt: number;
  completedAt: number | null;
  durationSeconds: number | null;
  exerciseCount: number;
  totalSets: number;
  totalVolume: number;
  hasPR: boolean;
}

export interface ActiveWorkoutExercise extends WorkoutExercise {
  exerciseName: string;
  muscleGroup: string;
}

export interface ActiveWorkout {
  id: string;
  routineId: string | null;
  name: string | null;
  startedAt: number;
  notes: string | null;
  tags: string[];
  exercises: ActiveWorkoutExercise[];
}

export type WorkoutTag = '#deload' | '#injury' | '#pr' | '#light' | '#heavy' | '#test';

export const WORKOUT_TAGS: WorkoutTag[] = ['#deload', '#injury', '#pr', '#light', '#heavy', '#test'];
