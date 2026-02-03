import type { UnitSystem } from '@/types';

/**
 * Format weight with unit
 */
export function formatWeight(
  weight: number | null | undefined,
  units: UnitSystem = 'kg',
  showUnit: boolean = true
): string {
  if (weight === null || weight === undefined) return '—';
  
  const value = units === 'lbs' ? Math.round(weight * 2.205) : weight;
  return showUnit ? `${value} ${units}` : `${value}`;
}

/**
 * Convert weight between units
 */
export function convertWeight(weight: number, from: UnitSystem, to: UnitSystem): number {
  if (from === to) return weight;
  return from === 'kg' ? weight * 2.205 : weight / 2.205;
}

/**
 * Format weight for input fields (no unit, user-facing units)
 */
export function formatWeightInput(
  weight: number | null | undefined,
  units: UnitSystem = 'kg'
): string {
  if (weight === null || weight === undefined) return '';
  const value = convertWeight(weight, 'kg', units);
  const rounded = units === 'lbs' ? Math.round(value) : Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? rounded.toString() : rounded.toFixed(1);
}

/**
 * Parse input string to a weight in kg
 */
export function parseWeightInput(value: string, units: UnitSystem = 'kg'): number | null {
  const parsed = parseFloat(value);
  if (Number.isNaN(parsed)) return null;
  return units === 'lbs' ? convertWeight(parsed, 'lbs', 'kg') : parsed;
}

/**
 * Format duration in seconds to a readable string
 */
export function formatDuration(seconds: number | null | undefined): string {
  if (!seconds) return '0:00';
  
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  
  return `${minutes}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Format duration as human-readable text
 */
export function formatDurationText(seconds: number | null | undefined): string {
  if (!seconds) return '0 min';
  
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  
  if (hours > 0) {
    return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
  }
  
  return `${minutes} min`;
}

/**
 * Format a timestamp as a relative date string
 */
export function formatRelativeDate(timestamp: number | null | undefined): string {
  if (!timestamp) return 'Never';
  
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  
  if (diffDays === 0) {
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    if (diffHours === 0) {
      const diffMinutes = Math.floor(diffMs / (1000 * 60));
      if (diffMinutes < 1) return 'Just now';
      return `${diffMinutes}m ago`;
    }
    return `${diffHours}h ago`;
  }
  
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) {
    const weeks = Math.floor(diffDays / 7);
    return weeks === 1 ? '1 week ago' : `${weeks} weeks ago`;
  }
  
  return formatDate(timestamp);
}

/**
 * Format a timestamp as a date string
 */
export function formatDate(
  timestamp: number | null | undefined,
  options?: Intl.DateTimeFormatOptions
): string {
  if (!timestamp) return '';
  
  const date = new Date(timestamp);
  
  return date.toLocaleDateString(undefined, options || {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
  });
}

/**
 * Format a timestamp as a time string
 */
export function formatTime(timestamp: number | null | undefined): string {
  if (!timestamp) return '';
  
  const date = new Date(timestamp);
  return date.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

/**
 * Format a large number with k/M suffix
 */
export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined) return '0';
  
  if (value >= 1000000) {
    return `${(value / 1000000).toFixed(1)}M`;
  }
  if (value >= 1000) {
    return `${(value / 1000).toFixed(1)}k`;
  }
  
  return value.toString();
}

/**
 * Format volume (weight * reps)
 */
export function formatVolume(
  volume: number | null | undefined,
  units: UnitSystem = 'kg'
): string {
  if (volume === null || volume === undefined) return '0';
  
  const value = units === 'lbs' ? Math.round(volume * 2.205) : volume;
  
  return formatNumber(value);
}

/**
 * Calculate estimated 1RM using Brzycki formula
 */
export function calculateE1RM(weight: number, reps: number): number {
  if (reps <= 0 || reps > 12) return weight;
  if (reps === 1) return weight;
  
  return Math.round(weight * (36 / (37 - reps)) * 10) / 10;
}

/**
 * Format set data as a string
 */
export function formatSet(
  weight: number | null,
  reps: number | null,
  units: UnitSystem = 'kg'
): string {
  const weightStr = weight !== null ? formatWeight(weight, units, false) : '—';
  const repsStr = reps !== null ? reps : '—';
  
  return `${weightStr} × ${repsStr}`;
}

/**
 * Group an array of items by a key
 */
export function groupBy<T>(items: T[], keyFn: (item: T) => string): Record<string, T[]> {
  return items.reduce((acc, item) => {
    const key = keyFn(item);
    if (!acc[key]) {
      acc[key] = [];
    }
    acc[key].push(item);
    return acc;
  }, {} as Record<string, T[]>);
}

/**
 * Get the start of a day (midnight) for a timestamp
 */
export function startOfDay(timestamp: number): number {
  const date = new Date(timestamp);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

/**
 * Get the start of a week (Sunday midnight) for a timestamp
 */
export function startOfWeek(timestamp: number): number {
  const date = new Date(timestamp);
  date.setDate(date.getDate() - date.getDay());
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

/**
 * Check if two timestamps are on the same day
 */
export function isSameDay(ts1: number, ts2: number): boolean {
  const d1 = new Date(ts1);
  const d2 = new Date(ts2);
  return (
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate()
  );
}
