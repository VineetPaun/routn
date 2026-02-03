import { create } from 'zustand';
import type { PRType } from '@/types';

interface RestTimerState {
  isRunning: boolean;
  endTime: number | null;
  duration: number;
}

interface UIState {
  // Rest Timer
  restTimer: RestTimerState;
  
  // Gym Mode
  isGymModeActive: boolean;
  
  // PR Celebration
  prCelebration: {
    visible: boolean;
    exerciseId: string | null;
    exerciseName: string | null;
    prTypes: PRType[];
  };

  // Achievement Toast
  achievement: {
    visible: boolean;
    title: string | null;
    subtitle: string | null;
  };
  
  // Exercise Picker
  exercisePickerVisible: boolean;
  
  // Actions
  startRestTimer: (duration: number) => void;
  stopRestTimer: () => void;
  updateRestTimerEnd: (endTime: number | null) => void;
  activateGymMode: () => void;
  deactivateGymMode: () => void;
  toggleGymMode: () => void;
  showPRCelebration: (exerciseId: string, exerciseName: string, prTypes: PRType[]) => void;
  hidePRCelebration: () => void;
  showAchievement: (title: string, subtitle?: string | null) => void;
  hideAchievement: () => void;
  setExercisePickerVisible: (visible: boolean) => void;
}

export const useUIStore = create<UIState>((set, get) => ({
  restTimer: {
    isRunning: false,
    endTime: null,
    duration: 0,
  },
  
  isGymModeActive: false,
  
  prCelebration: {
    visible: false,
    exerciseId: null,
    exerciseName: null,
    prTypes: [],
  },

  achievement: {
    visible: false,
    title: null,
    subtitle: null,
  },
  
  exercisePickerVisible: false,

  startRestTimer: (duration) => {
    const endTime = Date.now() + duration * 1000;
    set({
      restTimer: {
        isRunning: true,
        endTime,
        duration,
      },
    });
  },

  stopRestTimer: () => {
    set({
      restTimer: {
        isRunning: false,
        endTime: null,
        duration: 0,
      },
    });
  },

  updateRestTimerEnd: (endTime) => {
    set((state) => ({
      restTimer: {
        ...state.restTimer,
        endTime,
        isRunning: endTime !== null,
      },
    }));
  },

  activateGymMode: () => set({ isGymModeActive: true }),
  
  deactivateGymMode: () => set({ isGymModeActive: false }),
  
  toggleGymMode: () => set((state) => ({ isGymModeActive: !state.isGymModeActive })),

  showPRCelebration: (exerciseId, exerciseName, prTypes) => {
    set({
      prCelebration: {
        visible: true,
        exerciseId,
        exerciseName,
        prTypes,
      },
    });
    
    // Auto-hide after 3 seconds
    setTimeout(() => {
      const { prCelebration } = get();
      if (prCelebration.exerciseId === exerciseId) {
        set({
          prCelebration: {
            visible: false,
            exerciseId: null,
            exerciseName: null,
            prTypes: [],
          },
        });
      }
    }, 3000);
  },

  hidePRCelebration: () => {
    set({
      prCelebration: {
        visible: false,
        exerciseId: null,
        exerciseName: null,
        prTypes: [],
      },
    });
  },

  showAchievement: (title, subtitle) => {
    set({
      achievement: {
        visible: true,
        title,
        subtitle: subtitle ?? null,
      },
    });

    setTimeout(() => {
      const { achievement } = get();
      if (achievement.title === title) {
        set({
          achievement: {
            visible: false,
            title: null,
            subtitle: null,
          },
        });
      }
    }, 2200);
  },

  hideAchievement: () => {
    set({
      achievement: {
        visible: false,
        title: null,
        subtitle: null,
      },
    });
  },

  setExercisePickerVisible: (visible) => set({ exercisePickerVisible: visible }),
}));

// Selectors
export const useRestTimer = () => useUIStore((state) => state.restTimer);
export const useIsGymModeActive = () => useUIStore((state) => state.isGymModeActive);
export const usePRCelebration = () => useUIStore((state) => state.prCelebration);
export const useAchievement = () => useUIStore((state) => state.achievement);
export const useExercisePickerVisible = () => useUIStore((state) => state.exercisePickerVisible);
