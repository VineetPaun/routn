import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Settings, UnitSystem } from '@/types';
import { DEFAULT_SETTINGS } from '@/types';

interface SettingsState extends Settings {
  setUnits: (units: UnitSystem) => void;
  setRestTimer: (enabled: boolean, duration?: number) => void;
  setAutoStartRestTimer: (enabled: boolean) => void;
  setGymMode: (enabled: boolean) => void;
  setDefaultRPE: (rpe: number | null) => void;
  setShowWarmupSets: (show: boolean) => void;
  setVibrateOnTimerEnd: (vibrate: boolean) => void;
  completeOnboarding: () => void;
  resetSettings: () => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,

      setUnits: (units) => set({ units }),

      setRestTimer: (enabled, duration) =>
        set((state) => ({
          restTimerEnabled: enabled,
          restTimerDuration: duration ?? state.restTimerDuration,
        })),

      setAutoStartRestTimer: (enabled) => set({ autoStartRestTimer: enabled }),

      setGymMode: (enabled) => set({ gymModeEnabled: enabled }),

      setDefaultRPE: (rpe) => set({ defaultRPE: rpe }),

      setShowWarmupSets: (show) => set({ showWarmupSets: show }),

      setVibrateOnTimerEnd: (vibrate) => set({ vibrateOnTimerEnd: vibrate }),

      completeOnboarding: () => set({ hasSeenOnboarding: true }),

      resetSettings: () => set(DEFAULT_SETTINGS),
    }),
    {
      name: 'routn-settings',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

// Selectors
export const useUnits = () => useSettingsStore((state) => state.units);
export const useRestTimerSettings = () =>
  useSettingsStore((state) => ({
    enabled: state.restTimerEnabled,
    duration: state.restTimerDuration,
    autoStart: state.autoStartRestTimer,
  }));
export const useGymModeEnabled = () => useSettingsStore((state) => state.gymModeEnabled);
export const useHasSeenOnboarding = () => useSettingsStore((state) => state.hasSeenOnboarding);
