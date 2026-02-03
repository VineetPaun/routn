import { create } from 'zustand';
import type { ActiveWorkout, ActiveWorkoutExercise, SetData, PRType } from '@/types';
import * as db from '@/db';
import { useUIStore } from './ui';
import { v4 as uuid } from 'uuid';

interface WorkoutState {
  activeWorkout: ActiveWorkout | null;
  isLoading: boolean;
  recentPRs: { exerciseId: string; setId: string; types: PRType[] }[];

  // Actions
  loadActiveWorkout: () => Promise<void>;
  startWorkout: (routineId?: string, name?: string) => Promise<string>;
  resumeWorkout: (workoutId: string) => Promise<void>;
  addExercise: (exerciseId: string, exerciseName: string, muscleGroup: string) => Promise<void>;
  removeExercise: (workoutExerciseId: string) => Promise<void>;
  addSet: (workoutExerciseId: string, data?: Partial<SetData>) => Promise<string>;
  updateSet: (setId: string, data: Partial<SetData>) => Promise<void>;
  deleteSet: (setId: string) => Promise<void>;
  completeSet: (
    setId: string,
    weight: number,
    reps: number,
    exerciseId: string
  ) => Promise<{ prTypes: PRType[]; isFirstPR: boolean }>;
  updateExerciseNotes: (workoutExerciseId: string, notes: string | null) => void;
  updateWorkoutNotes: (notes: string | null) => Promise<void>;
  updateWorkoutTags: (tags: string[]) => Promise<void>;
  completeWorkout: (notes?: string) => Promise<void>;
  discardWorkout: () => Promise<void>;
  clearRecentPRs: () => void;
}

export const useWorkoutStore = create<WorkoutState>((set, get) => ({
  activeWorkout: null,
  isLoading: false,
  recentPRs: [],

  loadActiveWorkout: async () => {
    set({ isLoading: true });
    try {
      const incompleteId = await db.getIncompleteWorkout();
      if (incompleteId) {
        const workout = await db.getActiveWorkout(incompleteId);
        set({ activeWorkout: workout });
      }
    } finally {
      set({ isLoading: false });
    }
  },

  startWorkout: async (routineId, name) => {
    set({ isLoading: true });
    try {
      const workoutId = await db.createWorkout(routineId, name);

      // If starting from a routine, add all exercises
      if (routineId) {
        const routine = await db.getRoutineById(routineId);
        if (routine) {
          for (const exercise of routine.exercises) {
            const weId = await db.addExerciseToWorkout(workoutId, exercise.exerciseId);
            
            // Add default sets based on routine
            for (let i = 0; i < exercise.defaultSets; i++) {
              await db.addSet(weId, {
                weight: exercise.defaultWeight,
                reps: exercise.defaultReps,
              });
            }
          }
        }
      }

      const workout = await db.getActiveWorkout(workoutId);
      set({ activeWorkout: workout });
      return workoutId;
    } finally {
      set({ isLoading: false });
    }
  },

  resumeWorkout: async (workoutId) => {
    set({ isLoading: true });
    try {
      const workout = await db.getActiveWorkout(workoutId);
      set({ activeWorkout: workout });
    } finally {
      set({ isLoading: false });
    }
  },

  addExercise: async (exerciseId, exerciseName, muscleGroup) => {
    const { activeWorkout } = get();
    if (!activeWorkout) return;

    const workoutExerciseId = await db.addExerciseToWorkout(activeWorkout.id, exerciseId);

    // Add one empty set
    const setId = await db.addSet(workoutExerciseId, {});

    // Get last workout data for auto-fill suggestion
    const lastWorkout = await db.getLastWorkoutForExercise(exerciseId);

    const newExercise: ActiveWorkoutExercise = {
      id: workoutExerciseId,
      workoutId: activeWorkout.id,
      exerciseId,
      position: activeWorkout.exercises.length,
      notes: null,
      exerciseName,
      muscleGroup,
      sets: [{
        id: setId,
        workoutExerciseId,
        setNumber: 1,
        weight: lastWorkout?.weight ?? null,
        reps: lastWorkout?.reps ?? null,
        rpe: null,
        isWarmup: false,
        isPR: false,
        completedAt: null,
        notes: null,
      }],
    };

    set({
      activeWorkout: {
        ...activeWorkout,
        exercises: [...activeWorkout.exercises, newExercise],
      },
    });
  },

  removeExercise: async (workoutExerciseId) => {
    const { activeWorkout } = get();
    if (!activeWorkout) return;

    await db.removeExerciseFromWorkout(workoutExerciseId);

    set({
      activeWorkout: {
        ...activeWorkout,
        exercises: activeWorkout.exercises.filter((e) => e.id !== workoutExerciseId),
      },
    });
  },

  addSet: async (workoutExerciseId, data) => {
    const { activeWorkout } = get();
    if (!activeWorkout) return '';

    const exercise = activeWorkout.exercises.find((e) => e.id === workoutExerciseId);
    if (!exercise) return '';

    // Auto-fill from last set or previous workout
    const lastSet = exercise.sets[exercise.sets.length - 1];
    const setData: Partial<SetData> = {
      weight: data?.weight ?? lastSet?.weight ?? null,
      reps: data?.reps ?? lastSet?.reps ?? null,
      rpe: data?.rpe ?? null,
      isWarmup: data?.isWarmup ?? false,
    };

    const setId = await db.addSet(workoutExerciseId, setData);

    const newSet: SetData = {
      id: setId,
      workoutExerciseId,
      setNumber: exercise.sets.length + 1,
      weight: setData.weight ?? null,
      reps: setData.reps ?? null,
      rpe: setData.rpe ?? null,
      isWarmup: setData.isWarmup ?? false,
      isPR: false,
      completedAt: null,
      notes: null,
    };

    set({
      activeWorkout: {
        ...activeWorkout,
        exercises: activeWorkout.exercises.map((e) =>
          e.id === workoutExerciseId
            ? { ...e, sets: [...e.sets, newSet] }
            : e
        ),
      },
    });

    return setId;
  },

  updateSet: async (setId, data) => {
    const { activeWorkout } = get();
    if (!activeWorkout) return;

    await db.updateSet(setId, data);

    set({
      activeWorkout: {
        ...activeWorkout,
        exercises: activeWorkout.exercises.map((e) => ({
          ...e,
          sets: e.sets.map((s) =>
            s.id === setId ? { ...s, ...data } : s
          ),
        })),
      },
    });
  },

  deleteSet: async (setId) => {
    const { activeWorkout } = get();
    if (!activeWorkout) return;

    await db.deleteSet(setId);

    set({
      activeWorkout: {
        ...activeWorkout,
        exercises: activeWorkout.exercises.map((e) => ({
          ...e,
          sets: e.sets.filter((s) => s.id !== setId),
        })),
      },
    });
  },

  completeSet: async (setId, weight, reps, exerciseId) => {
    const now = Date.now();

    const prCountBefore = await db.getPersonalRecordCount();

    // Update the set with completion time
    await db.updateSet(setId, { weight, reps, completedAt: now });

    // Check for PRs
    const newPRs = await db.checkAndRecordPR(exerciseId, setId, weight, reps);
    const isFirstPR = prCountBefore === 0 && newPRs.length > 0;

    // Update local state
    const { activeWorkout, recentPRs } = get();
    if (activeWorkout) {
      set({
        activeWorkout: {
          ...activeWorkout,
          exercises: activeWorkout.exercises.map((e) => ({
            ...e,
            sets: e.sets.map((s) =>
              s.id === setId
                ? { ...s, weight, reps, completedAt: now, isPR: newPRs.length > 0 }
                : s
            ),
          })),
        },
        recentPRs: newPRs.length > 0
          ? [...recentPRs, { exerciseId, setId, types: newPRs }]
          : recentPRs,
      });
    }

    return { prTypes: newPRs, isFirstPR };
  },

  updateExerciseNotes: (workoutExerciseId, notes) => {
    const { activeWorkout } = get();
    if (!activeWorkout) return;

    void db.updateWorkoutExerciseNotes(workoutExerciseId, notes);

    set({
      activeWorkout: {
        ...activeWorkout,
        exercises: activeWorkout.exercises.map((e) =>
          e.id === workoutExerciseId ? { ...e, notes } : e
        ),
      },
    });
  },

  updateWorkoutNotes: async (notes) => {
    const { activeWorkout } = get();
    if (!activeWorkout) return;

    await db.updateWorkoutNotes(activeWorkout.id, notes);

    set({
      activeWorkout: {
        ...activeWorkout,
        notes,
      },
    });
  },

  updateWorkoutTags: async (tags) => {
    const { activeWorkout } = get();
    if (!activeWorkout) return;

    await db.updateWorkoutTags(activeWorkout.id, tags);

    set({
      activeWorkout: {
        ...activeWorkout,
        tags,
      },
    });
  },

  completeWorkout: async (notes) => {
    const { activeWorkout } = get();
    if (!activeWorkout) return;

    await db.completeWorkout(activeWorkout.id, notes);
    set({ activeWorkout: null, recentPRs: [] });

    const { showAchievement } = useUIStore.getState();
    const streak = await db.getStreakData();
    const milestones = [3, 7, 14, 30];

    for (const milestone of milestones) {
      const key = `achievement_streak_${milestone}`;
      const seen = await db.getMetadata(key);
      if (!seen && streak.currentStreak >= milestone) {
        showAchievement(
          `${milestone}-Day Streak`,
          'Consistency adds up.'
        );
        await db.setMetadata(key, Date.now().toString());
        break;
      }
    }
  },

  discardWorkout: async () => {
    const { activeWorkout } = get();
    if (!activeWorkout) return;

    await db.deleteWorkout(activeWorkout.id);
    set({ activeWorkout: null, recentPRs: [] });
  },

  clearRecentPRs: () => set({ recentPRs: [] }),
}));

// Selectors
export const useActiveWorkout = () => useWorkoutStore((state) => state.activeWorkout);
export const useIsWorkoutActive = () => useWorkoutStore((state) => state.activeWorkout !== null);
export const useWorkoutExercises = () =>
  useWorkoutStore((state) => state.activeWorkout?.exercises ?? []);
export const useRecentPRs = () => useWorkoutStore((state) => state.recentPRs);
