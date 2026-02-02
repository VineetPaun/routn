export type PRType = 'max_weight' | 'max_reps' | 'max_volume' | 'estimated_1rm';

export interface PersonalRecord {
  id: string;
  exerciseId: string;
  prType: PRType;
  value: number;
  setId: string;
  achievedAt: number;
}

export interface PersonalRecordDB {
  id: string;
  exercise_id: string;
  pr_type: string;
  value: number;
  set_id: string;
  achieved_at: number;
}

export interface ExerciseStats {
  exerciseId: string;
  exerciseName: string;
  maxWeight: number | null;
  maxReps: number | null;
  maxVolume: number | null;
  estimated1RM: number | null;
  totalSets: number;
  totalReps: number;
  totalVolume: number;
  workoutCount: number;
  lastPerformedAt: number | null;
}

export interface VolumeData {
  date: string;
  volume: number;
  muscleGroup: string;
}

export interface ProgressDataPoint {
  date: number;
  value: number;
}

export interface MuscleGroupVolume {
  muscleGroup: string;
  volume: number;
  setCount: number;
  percentage: number;
}

export interface WeeklyVolume {
  weekStart: number;
  weekEnd: number;
  muscleGroups: MuscleGroupVolume[];
  totalVolume: number;
}

export interface StreakData {
  currentStreak: number;
  longestStreak: number;
  totalWorkouts: number;
  thisWeekWorkouts: number;
  thisMonthWorkouts: number;
}

export interface ExerciseHistory {
  date: number;
  workoutId: string;
  sets: {
    setNumber: number;
    weight: number | null;
    reps: number | null;
    rpe: number | null;
    isPR: boolean;
  }[];
  bestSet: {
    weight: number;
    reps: number;
    volume: number;
  } | null;
}
