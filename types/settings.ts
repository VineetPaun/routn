export type UnitSystem = 'kg' | 'lbs';

export interface Settings {
  units: UnitSystem;
  restTimerEnabled: boolean;
  restTimerDuration: number;
  autoStartRestTimer: boolean;
  gymModeEnabled: boolean;
  hasSeenOnboarding: boolean;
  defaultRPE: number | null;
  showWarmupSets: boolean;
  vibrateOnTimerEnd: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  units: 'kg',
  restTimerEnabled: true,
  restTimerDuration: 90,
  autoStartRestTimer: true,
  gymModeEnabled: false,
  hasSeenOnboarding: false,
  defaultRPE: null,
  showWarmupSets: true,
  vibrateOnTimerEnd: true,
};
