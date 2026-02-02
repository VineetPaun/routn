import * as SQLite from 'expo-sqlite';
import { v4 as uuid } from 'uuid';
import type { MuscleGroup, ExerciseCategory, Equipment } from '@/types';

interface SeedExercise {
  name: string;
  muscleGroup: MuscleGroup;
  secondaryMuscles: MuscleGroup[];
  category: ExerciseCategory;
  equipment: Equipment | null;
}

const EXERCISES: SeedExercise[] = [
  // === CHEST ===
  { name: 'Barbell Bench Press', muscleGroup: 'chest', secondaryMuscles: ['triceps', 'shoulders'], category: 'compound', equipment: 'barbell' },
  { name: 'Incline Barbell Bench Press', muscleGroup: 'chest', secondaryMuscles: ['triceps', 'shoulders'], category: 'compound', equipment: 'barbell' },
  { name: 'Decline Barbell Bench Press', muscleGroup: 'chest', secondaryMuscles: ['triceps'], category: 'compound', equipment: 'barbell' },
  { name: 'Dumbbell Bench Press', muscleGroup: 'chest', secondaryMuscles: ['triceps', 'shoulders'], category: 'compound', equipment: 'dumbbell' },
  { name: 'Incline Dumbbell Press', muscleGroup: 'chest', secondaryMuscles: ['triceps', 'shoulders'], category: 'compound', equipment: 'dumbbell' },
  { name: 'Decline Dumbbell Press', muscleGroup: 'chest', secondaryMuscles: ['triceps'], category: 'compound', equipment: 'dumbbell' },
  { name: 'Dumbbell Fly', muscleGroup: 'chest', secondaryMuscles: [], category: 'isolation', equipment: 'dumbbell' },
  { name: 'Incline Dumbbell Fly', muscleGroup: 'chest', secondaryMuscles: [], category: 'isolation', equipment: 'dumbbell' },
  { name: 'Cable Fly', muscleGroup: 'chest', secondaryMuscles: [], category: 'isolation', equipment: 'cable' },
  { name: 'Cable Crossover', muscleGroup: 'chest', secondaryMuscles: [], category: 'isolation', equipment: 'cable' },
  { name: 'Low Cable Fly', muscleGroup: 'chest', secondaryMuscles: [], category: 'isolation', equipment: 'cable' },
  { name: 'Chest Dip', muscleGroup: 'chest', secondaryMuscles: ['triceps', 'shoulders'], category: 'compound', equipment: 'bodyweight' },
  { name: 'Push-up', muscleGroup: 'chest', secondaryMuscles: ['triceps', 'shoulders'], category: 'bodyweight', equipment: 'bodyweight' },
  { name: 'Incline Push-up', muscleGroup: 'chest', secondaryMuscles: ['triceps', 'shoulders'], category: 'bodyweight', equipment: 'bodyweight' },
  { name: 'Decline Push-up', muscleGroup: 'chest', secondaryMuscles: ['triceps', 'shoulders'], category: 'bodyweight', equipment: 'bodyweight' },
  { name: 'Machine Chest Press', muscleGroup: 'chest', secondaryMuscles: ['triceps'], category: 'compound', equipment: 'machine' },
  { name: 'Pec Deck', muscleGroup: 'chest', secondaryMuscles: [], category: 'isolation', equipment: 'machine' },
  { name: 'Smith Machine Bench Press', muscleGroup: 'chest', secondaryMuscles: ['triceps', 'shoulders'], category: 'compound', equipment: 'smith_machine' },

  // === BACK ===
  { name: 'Conventional Deadlift', muscleGroup: 'back', secondaryMuscles: ['hamstrings', 'glutes', 'core'], category: 'compound', equipment: 'barbell' },
  { name: 'Sumo Deadlift', muscleGroup: 'back', secondaryMuscles: ['quads', 'glutes', 'core'], category: 'compound', equipment: 'barbell' },
  { name: 'Romanian Deadlift', muscleGroup: 'back', secondaryMuscles: ['hamstrings', 'glutes'], category: 'compound', equipment: 'barbell' },
  { name: 'Barbell Row', muscleGroup: 'back', secondaryMuscles: ['biceps'], category: 'compound', equipment: 'barbell' },
  { name: 'Pendlay Row', muscleGroup: 'back', secondaryMuscles: ['biceps'], category: 'compound', equipment: 'barbell' },
  { name: 'T-Bar Row', muscleGroup: 'back', secondaryMuscles: ['biceps'], category: 'compound', equipment: 'barbell' },
  { name: 'Dumbbell Row', muscleGroup: 'back', secondaryMuscles: ['biceps'], category: 'compound', equipment: 'dumbbell' },
  { name: 'Chest Supported Row', muscleGroup: 'back', secondaryMuscles: ['biceps'], category: 'compound', equipment: 'dumbbell' },
  { name: 'Pull-up', muscleGroup: 'back', secondaryMuscles: ['biceps'], category: 'compound', equipment: 'bodyweight' },
  { name: 'Chin-up', muscleGroup: 'back', secondaryMuscles: ['biceps'], category: 'compound', equipment: 'bodyweight' },
  { name: 'Neutral Grip Pull-up', muscleGroup: 'back', secondaryMuscles: ['biceps'], category: 'compound', equipment: 'bodyweight' },
  { name: 'Lat Pulldown', muscleGroup: 'back', secondaryMuscles: ['biceps'], category: 'compound', equipment: 'cable' },
  { name: 'Close Grip Lat Pulldown', muscleGroup: 'back', secondaryMuscles: ['biceps'], category: 'compound', equipment: 'cable' },
  { name: 'Straight Arm Pulldown', muscleGroup: 'back', secondaryMuscles: [], category: 'isolation', equipment: 'cable' },
  { name: 'Seated Cable Row', muscleGroup: 'back', secondaryMuscles: ['biceps'], category: 'compound', equipment: 'cable' },
  { name: 'Face Pull', muscleGroup: 'back', secondaryMuscles: ['shoulders'], category: 'isolation', equipment: 'cable' },
  { name: 'Machine Row', muscleGroup: 'back', secondaryMuscles: ['biceps'], category: 'compound', equipment: 'machine' },
  { name: 'Inverted Row', muscleGroup: 'back', secondaryMuscles: ['biceps'], category: 'bodyweight', equipment: 'bodyweight' },
  { name: 'Rack Pull', muscleGroup: 'back', secondaryMuscles: ['glutes'], category: 'compound', equipment: 'barbell' },
  { name: 'Meadows Row', muscleGroup: 'back', secondaryMuscles: ['biceps'], category: 'compound', equipment: 'barbell' },

  // === SHOULDERS ===
  { name: 'Overhead Press', muscleGroup: 'shoulders', secondaryMuscles: ['triceps'], category: 'compound', equipment: 'barbell' },
  { name: 'Seated Overhead Press', muscleGroup: 'shoulders', secondaryMuscles: ['triceps'], category: 'compound', equipment: 'barbell' },
  { name: 'Push Press', muscleGroup: 'shoulders', secondaryMuscles: ['triceps', 'quads'], category: 'compound', equipment: 'barbell' },
  { name: 'Dumbbell Shoulder Press', muscleGroup: 'shoulders', secondaryMuscles: ['triceps'], category: 'compound', equipment: 'dumbbell' },
  { name: 'Arnold Press', muscleGroup: 'shoulders', secondaryMuscles: ['triceps'], category: 'compound', equipment: 'dumbbell' },
  { name: 'Lateral Raise', muscleGroup: 'shoulders', secondaryMuscles: [], category: 'isolation', equipment: 'dumbbell' },
  { name: 'Cable Lateral Raise', muscleGroup: 'shoulders', secondaryMuscles: [], category: 'isolation', equipment: 'cable' },
  { name: 'Front Raise', muscleGroup: 'shoulders', secondaryMuscles: [], category: 'isolation', equipment: 'dumbbell' },
  { name: 'Rear Delt Fly', muscleGroup: 'shoulders', secondaryMuscles: ['back'], category: 'isolation', equipment: 'dumbbell' },
  { name: 'Reverse Pec Deck', muscleGroup: 'shoulders', secondaryMuscles: ['back'], category: 'isolation', equipment: 'machine' },
  { name: 'Upright Row', muscleGroup: 'shoulders', secondaryMuscles: ['biceps'], category: 'compound', equipment: 'barbell' },
  { name: 'Machine Shoulder Press', muscleGroup: 'shoulders', secondaryMuscles: ['triceps'], category: 'compound', equipment: 'machine' },
  { name: 'Shrugs', muscleGroup: 'shoulders', secondaryMuscles: [], category: 'isolation', equipment: 'dumbbell' },
  { name: 'Barbell Shrugs', muscleGroup: 'shoulders', secondaryMuscles: [], category: 'isolation', equipment: 'barbell' },

  // === BICEPS ===
  { name: 'Barbell Curl', muscleGroup: 'biceps', secondaryMuscles: ['forearms'], category: 'isolation', equipment: 'barbell' },
  { name: 'EZ Bar Curl', muscleGroup: 'biceps', secondaryMuscles: ['forearms'], category: 'isolation', equipment: 'ez_bar' },
  { name: 'Dumbbell Curl', muscleGroup: 'biceps', secondaryMuscles: ['forearms'], category: 'isolation', equipment: 'dumbbell' },
  { name: 'Hammer Curl', muscleGroup: 'biceps', secondaryMuscles: ['forearms'], category: 'isolation', equipment: 'dumbbell' },
  { name: 'Incline Dumbbell Curl', muscleGroup: 'biceps', secondaryMuscles: [], category: 'isolation', equipment: 'dumbbell' },
  { name: 'Preacher Curl', muscleGroup: 'biceps', secondaryMuscles: [], category: 'isolation', equipment: 'ez_bar' },
  { name: 'Concentration Curl', muscleGroup: 'biceps', secondaryMuscles: [], category: 'isolation', equipment: 'dumbbell' },
  { name: 'Cable Curl', muscleGroup: 'biceps', secondaryMuscles: [], category: 'isolation', equipment: 'cable' },
  { name: 'Spider Curl', muscleGroup: 'biceps', secondaryMuscles: [], category: 'isolation', equipment: 'dumbbell' },
  { name: 'Machine Curl', muscleGroup: 'biceps', secondaryMuscles: [], category: 'isolation', equipment: 'machine' },

  // === TRICEPS ===
  { name: 'Close Grip Bench Press', muscleGroup: 'triceps', secondaryMuscles: ['chest'], category: 'compound', equipment: 'barbell' },
  { name: 'Tricep Dip', muscleGroup: 'triceps', secondaryMuscles: ['chest', 'shoulders'], category: 'compound', equipment: 'bodyweight' },
  { name: 'Skull Crusher', muscleGroup: 'triceps', secondaryMuscles: [], category: 'isolation', equipment: 'ez_bar' },
  { name: 'Overhead Tricep Extension', muscleGroup: 'triceps', secondaryMuscles: [], category: 'isolation', equipment: 'dumbbell' },
  { name: 'Tricep Pushdown', muscleGroup: 'triceps', secondaryMuscles: [], category: 'isolation', equipment: 'cable' },
  { name: 'Rope Pushdown', muscleGroup: 'triceps', secondaryMuscles: [], category: 'isolation', equipment: 'cable' },
  { name: 'Overhead Cable Extension', muscleGroup: 'triceps', secondaryMuscles: [], category: 'isolation', equipment: 'cable' },
  { name: 'Tricep Kickback', muscleGroup: 'triceps', secondaryMuscles: [], category: 'isolation', equipment: 'dumbbell' },
  { name: 'Diamond Push-up', muscleGroup: 'triceps', secondaryMuscles: ['chest'], category: 'bodyweight', equipment: 'bodyweight' },
  { name: 'JM Press', muscleGroup: 'triceps', secondaryMuscles: ['chest'], category: 'compound', equipment: 'barbell' },

  // === QUADS ===
  { name: 'Back Squat', muscleGroup: 'quads', secondaryMuscles: ['glutes', 'hamstrings', 'core'], category: 'compound', equipment: 'barbell' },
  { name: 'Front Squat', muscleGroup: 'quads', secondaryMuscles: ['glutes', 'core'], category: 'compound', equipment: 'barbell' },
  { name: 'Goblet Squat', muscleGroup: 'quads', secondaryMuscles: ['glutes', 'core'], category: 'compound', equipment: 'dumbbell' },
  { name: 'Leg Press', muscleGroup: 'quads', secondaryMuscles: ['glutes', 'hamstrings'], category: 'compound', equipment: 'machine' },
  { name: 'Hack Squat', muscleGroup: 'quads', secondaryMuscles: ['glutes'], category: 'compound', equipment: 'machine' },
  { name: 'Leg Extension', muscleGroup: 'quads', secondaryMuscles: [], category: 'isolation', equipment: 'machine' },
  { name: 'Bulgarian Split Squat', muscleGroup: 'quads', secondaryMuscles: ['glutes'], category: 'compound', equipment: 'dumbbell' },
  { name: 'Walking Lunge', muscleGroup: 'quads', secondaryMuscles: ['glutes', 'hamstrings'], category: 'compound', equipment: 'dumbbell' },
  { name: 'Reverse Lunge', muscleGroup: 'quads', secondaryMuscles: ['glutes'], category: 'compound', equipment: 'dumbbell' },
  { name: 'Step Up', muscleGroup: 'quads', secondaryMuscles: ['glutes'], category: 'compound', equipment: 'dumbbell' },
  { name: 'Sissy Squat', muscleGroup: 'quads', secondaryMuscles: [], category: 'isolation', equipment: 'bodyweight' },
  { name: 'Smith Machine Squat', muscleGroup: 'quads', secondaryMuscles: ['glutes'], category: 'compound', equipment: 'smith_machine' },

  // === HAMSTRINGS ===
  { name: 'Lying Leg Curl', muscleGroup: 'hamstrings', secondaryMuscles: [], category: 'isolation', equipment: 'machine' },
  { name: 'Seated Leg Curl', muscleGroup: 'hamstrings', secondaryMuscles: [], category: 'isolation', equipment: 'machine' },
  { name: 'Stiff Leg Deadlift', muscleGroup: 'hamstrings', secondaryMuscles: ['back', 'glutes'], category: 'compound', equipment: 'barbell' },
  { name: 'Dumbbell Romanian Deadlift', muscleGroup: 'hamstrings', secondaryMuscles: ['back', 'glutes'], category: 'compound', equipment: 'dumbbell' },
  { name: 'Good Morning', muscleGroup: 'hamstrings', secondaryMuscles: ['back', 'glutes'], category: 'compound', equipment: 'barbell' },
  { name: 'Nordic Curl', muscleGroup: 'hamstrings', secondaryMuscles: [], category: 'isolation', equipment: 'bodyweight' },
  { name: 'Glute Ham Raise', muscleGroup: 'hamstrings', secondaryMuscles: ['glutes'], category: 'compound', equipment: 'machine' },
  { name: 'Single Leg Romanian Deadlift', muscleGroup: 'hamstrings', secondaryMuscles: ['glutes'], category: 'compound', equipment: 'dumbbell' },

  // === GLUTES ===
  { name: 'Hip Thrust', muscleGroup: 'glutes', secondaryMuscles: ['hamstrings'], category: 'compound', equipment: 'barbell' },
  { name: 'Barbell Glute Bridge', muscleGroup: 'glutes', secondaryMuscles: ['hamstrings'], category: 'compound', equipment: 'barbell' },
  { name: 'Cable Kickback', muscleGroup: 'glutes', secondaryMuscles: [], category: 'isolation', equipment: 'cable' },
  { name: 'Cable Pull Through', muscleGroup: 'glutes', secondaryMuscles: ['hamstrings'], category: 'compound', equipment: 'cable' },
  { name: 'Hip Abduction Machine', muscleGroup: 'glutes', secondaryMuscles: [], category: 'isolation', equipment: 'machine' },
  { name: 'Sumo Squat', muscleGroup: 'glutes', secondaryMuscles: ['quads'], category: 'compound', equipment: 'dumbbell' },
  { name: 'Frog Pump', muscleGroup: 'glutes', secondaryMuscles: [], category: 'isolation', equipment: 'bodyweight' },
  { name: 'Single Leg Hip Thrust', muscleGroup: 'glutes', secondaryMuscles: [], category: 'isolation', equipment: 'bodyweight' },

  // === CALVES ===
  { name: 'Standing Calf Raise', muscleGroup: 'calves', secondaryMuscles: [], category: 'isolation', equipment: 'machine' },
  { name: 'Seated Calf Raise', muscleGroup: 'calves', secondaryMuscles: [], category: 'isolation', equipment: 'machine' },
  { name: 'Leg Press Calf Raise', muscleGroup: 'calves', secondaryMuscles: [], category: 'isolation', equipment: 'machine' },
  { name: 'Smith Machine Calf Raise', muscleGroup: 'calves', secondaryMuscles: [], category: 'isolation', equipment: 'smith_machine' },
  { name: 'Single Leg Calf Raise', muscleGroup: 'calves', secondaryMuscles: [], category: 'isolation', equipment: 'bodyweight' },

  // === CORE ===
  { name: 'Plank', muscleGroup: 'core', secondaryMuscles: [], category: 'bodyweight', equipment: 'bodyweight' },
  { name: 'Side Plank', muscleGroup: 'core', secondaryMuscles: [], category: 'bodyweight', equipment: 'bodyweight' },
  { name: 'Hanging Leg Raise', muscleGroup: 'core', secondaryMuscles: [], category: 'bodyweight', equipment: 'bodyweight' },
  { name: 'Hanging Knee Raise', muscleGroup: 'core', secondaryMuscles: [], category: 'bodyweight', equipment: 'bodyweight' },
  { name: 'Ab Wheel Rollout', muscleGroup: 'core', secondaryMuscles: [], category: 'bodyweight', equipment: 'other' },
  { name: 'Cable Crunch', muscleGroup: 'core', secondaryMuscles: [], category: 'isolation', equipment: 'cable' },
  { name: 'Woodchop', muscleGroup: 'core', secondaryMuscles: [], category: 'compound', equipment: 'cable' },
  { name: 'Russian Twist', muscleGroup: 'core', secondaryMuscles: [], category: 'bodyweight', equipment: 'bodyweight' },
  { name: 'Dead Bug', muscleGroup: 'core', secondaryMuscles: [], category: 'bodyweight', equipment: 'bodyweight' },
  { name: 'Bird Dog', muscleGroup: 'core', secondaryMuscles: ['back'], category: 'bodyweight', equipment: 'bodyweight' },
  { name: 'Crunch', muscleGroup: 'core', secondaryMuscles: [], category: 'bodyweight', equipment: 'bodyweight' },
  { name: 'Reverse Crunch', muscleGroup: 'core', secondaryMuscles: [], category: 'bodyweight', equipment: 'bodyweight' },
  { name: 'Bicycle Crunch', muscleGroup: 'core', secondaryMuscles: [], category: 'bodyweight', equipment: 'bodyweight' },

  // === FOREARMS ===
  { name: 'Wrist Curl', muscleGroup: 'forearms', secondaryMuscles: [], category: 'isolation', equipment: 'dumbbell' },
  { name: 'Reverse Wrist Curl', muscleGroup: 'forearms', secondaryMuscles: [], category: 'isolation', equipment: 'dumbbell' },
  { name: 'Farmers Walk', muscleGroup: 'forearms', secondaryMuscles: ['core', 'shoulders'], category: 'compound', equipment: 'dumbbell' },
  { name: 'Plate Pinch', muscleGroup: 'forearms', secondaryMuscles: [], category: 'isolation', equipment: 'other' },

  // === FULL BODY / OLYMPIC ===
  { name: 'Power Clean', muscleGroup: 'full_body', secondaryMuscles: ['back', 'shoulders', 'quads'], category: 'compound', equipment: 'barbell' },
  { name: 'Hang Clean', muscleGroup: 'full_body', secondaryMuscles: ['back', 'shoulders'], category: 'compound', equipment: 'barbell' },
  { name: 'Clean and Press', muscleGroup: 'full_body', secondaryMuscles: ['back', 'shoulders', 'quads'], category: 'compound', equipment: 'barbell' },
  { name: 'Snatch', muscleGroup: 'full_body', secondaryMuscles: ['back', 'shoulders', 'quads'], category: 'compound', equipment: 'barbell' },
  { name: 'Thruster', muscleGroup: 'full_body', secondaryMuscles: ['quads', 'shoulders'], category: 'compound', equipment: 'barbell' },
  { name: 'Dumbbell Thruster', muscleGroup: 'full_body', secondaryMuscles: ['quads', 'shoulders'], category: 'compound', equipment: 'dumbbell' },
  { name: 'Kettlebell Swing', muscleGroup: 'full_body', secondaryMuscles: ['glutes', 'hamstrings', 'core'], category: 'compound', equipment: 'kettlebell' },
  { name: 'Turkish Get Up', muscleGroup: 'full_body', secondaryMuscles: ['shoulders', 'core'], category: 'compound', equipment: 'kettlebell' },
  { name: 'Burpee', muscleGroup: 'full_body', secondaryMuscles: ['chest', 'quads'], category: 'cardio', equipment: 'bodyweight' },
  { name: 'Man Maker', muscleGroup: 'full_body', secondaryMuscles: ['chest', 'shoulders', 'back'], category: 'compound', equipment: 'dumbbell' },

  // === CARDIO ===
  { name: 'Treadmill Run', muscleGroup: 'cardio', secondaryMuscles: [], category: 'cardio', equipment: 'machine' },
  { name: 'Stationary Bike', muscleGroup: 'cardio', secondaryMuscles: ['quads'], category: 'cardio', equipment: 'machine' },
  { name: 'Rowing Machine', muscleGroup: 'cardio', secondaryMuscles: ['back', 'biceps'], category: 'cardio', equipment: 'machine' },
  { name: 'Elliptical', muscleGroup: 'cardio', secondaryMuscles: [], category: 'cardio', equipment: 'machine' },
  { name: 'Stair Climber', muscleGroup: 'cardio', secondaryMuscles: ['quads', 'glutes'], category: 'cardio', equipment: 'machine' },
  { name: 'Jump Rope', muscleGroup: 'cardio', secondaryMuscles: ['calves'], category: 'cardio', equipment: 'other' },
  { name: 'Battle Ropes', muscleGroup: 'cardio', secondaryMuscles: ['shoulders', 'core'], category: 'cardio', equipment: 'other' },
  { name: 'Box Jump', muscleGroup: 'cardio', secondaryMuscles: ['quads', 'glutes'], category: 'cardio', equipment: 'other' },
];

export async function seedExercises(db: SQLite.SQLiteDatabase): Promise<void> {
  const now = Date.now();
  
  const insertSQL = `
    INSERT INTO exercises (id, name, muscle_group, secondary_muscles, category, equipment, is_custom, is_favorite, notes, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, 0, 0, NULL, ?, ?)
  `;

  for (const exercise of EXERCISES) {
    await db.runAsync(insertSQL, [
      uuid(),
      exercise.name,
      exercise.muscleGroup,
      JSON.stringify(exercise.secondaryMuscles),
      exercise.category,
      exercise.equipment,
      now,
      now,
    ]);
  }
}

export function getExerciseCount(): number {
  return EXERCISES.length;
}
