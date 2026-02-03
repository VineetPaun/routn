import { getDatabase } from '../client';
import { v4 as uuid } from 'uuid';
import type {
  PersonalRecord,
  PersonalRecordDB,
  PRType,
  ExerciseStats,
  ExerciseHistory,
  ProgressDataPoint,
  MuscleGroupVolume,
  WeeklyVolume,
  StreakData,
} from '@/types';

function mapPR(row: PersonalRecordDB): PersonalRecord {
  return {
    id: row.id,
    exerciseId: row.exercise_id,
    prType: row.pr_type as PRType,
    value: row.value,
    setId: row.set_id,
    achievedAt: row.achieved_at,
  };
}

export async function getPRsForExercise(exerciseId: string): Promise<PersonalRecord[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<PersonalRecordDB>(
    'SELECT * FROM personal_records WHERE exercise_id = ? ORDER BY achieved_at DESC',
    [exerciseId]
  );
  return rows.map(mapPR);
}

export async function getPersonalRecordCount(): Promise<number> {
  const db = await getDatabase();
  const result = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM personal_records'
  );
  return result?.count ?? 0;
}

export async function getAllPersonalRecords(): Promise<PersonalRecord[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<PersonalRecordDB>(
    'SELECT * FROM personal_records ORDER BY achieved_at ASC'
  );
  return rows.map(mapPR);
}

export async function getCurrentPR(
  exerciseId: string,
  prType: PRType
): Promise<PersonalRecord | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<PersonalRecordDB>(
    `SELECT * FROM personal_records 
     WHERE exercise_id = ? AND pr_type = ?
     ORDER BY value DESC
     LIMIT 1`,
    [exerciseId, prType]
  );
  return row ? mapPR(row) : null;
}

export async function recordPR(
  exerciseId: string,
  prType: PRType,
  value: number,
  setId: string
): Promise<PersonalRecord> {
  const db = await getDatabase();
  const id = uuid();
  const now = Date.now();

  await db.runAsync(
    `INSERT INTO personal_records (id, exercise_id, pr_type, value, set_id, achieved_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [id, exerciseId, prType, value, setId, now]
  );

  // Also mark the set as a PR
  await db.runAsync('UPDATE sets SET is_pr = 1 WHERE id = ?', [setId]);

  return {
    id,
    exerciseId,
    prType,
    value,
    setId,
    achievedAt: now,
  };
}

export async function checkAndRecordPR(
  exerciseId: string,
  setId: string,
  weight: number,
  reps: number
): Promise<PRType[]> {
  const newPRs: PRType[] = [];

  // Check max weight
  const currentMaxWeight = await getCurrentPR(exerciseId, 'max_weight');
  if (!currentMaxWeight || weight > currentMaxWeight.value) {
    await recordPR(exerciseId, 'max_weight', weight, setId);
    newPRs.push('max_weight');
  }

  // Check max reps (only for the same or higher weight)
  const db = await getDatabase();
  const maxRepsResult = await db.getFirstAsync<{ max_reps: number | null }>(
    `SELECT MAX(s.reps) as max_reps
     FROM sets s
     JOIN workout_exercises we ON s.workout_exercise_id = we.id
     WHERE we.exercise_id = ? AND s.weight >= ? AND s.id != ?`,
    [exerciseId, weight, setId]
  );
  
  if (!maxRepsResult?.max_reps || reps > maxRepsResult.max_reps) {
    const currentMaxReps = await getCurrentPR(exerciseId, 'max_reps');
    if (!currentMaxReps || reps > currentMaxReps.value) {
      await recordPR(exerciseId, 'max_reps', reps, setId);
      newPRs.push('max_reps');
    }
  }

  // Check max volume (weight * reps)
  const volume = weight * reps;
  const currentMaxVolume = await getCurrentPR(exerciseId, 'max_volume');
  if (!currentMaxVolume || volume > currentMaxVolume.value) {
    await recordPR(exerciseId, 'max_volume', volume, setId);
    newPRs.push('max_volume');
  }

  // Calculate and check estimated 1RM (Brzycki formula)
  if (reps > 0 && reps <= 10) {
    const e1rm = weight * (36 / (37 - reps));
    const currentE1RM = await getCurrentPR(exerciseId, 'estimated_1rm');
    if (!currentE1RM || e1rm > currentE1RM.value) {
      await recordPR(exerciseId, 'estimated_1rm', Math.round(e1rm * 10) / 10, setId);
      newPRs.push('estimated_1rm');
    }
  }

  return newPRs;
}

export async function getExerciseStats(exerciseId: string): Promise<ExerciseStats | null> {
  const db = await getDatabase();

  const exerciseRow = await db.getFirstAsync<{ name: string }>(
    'SELECT name FROM exercises WHERE id = ?',
    [exerciseId]
  );

  if (!exerciseRow) return null;

  interface StatsRow {
    total_sets: number;
    total_reps: number;
    total_volume: number;
    workout_count: number;
    last_performed_at: number | null;
  }

  const statsRow = await db.getFirstAsync<StatsRow>(
    `SELECT 
      COUNT(s.id) as total_sets,
      SUM(COALESCE(s.reps, 0)) as total_reps,
      SUM(COALESCE(s.weight, 0) * COALESCE(s.reps, 0)) as total_volume,
      COUNT(DISTINCT we.workout_id) as workout_count,
      MAX(w.completed_at) as last_performed_at
     FROM sets s
     JOIN workout_exercises we ON s.workout_exercise_id = we.id
     JOIN workouts w ON we.workout_id = w.id
     WHERE we.exercise_id = ? AND w.completed_at IS NOT NULL`,
    [exerciseId]
  );

  const maxWeight = await getCurrentPR(exerciseId, 'max_weight');
  const maxReps = await getCurrentPR(exerciseId, 'max_reps');
  const maxVolume = await getCurrentPR(exerciseId, 'max_volume');
  const e1rm = await getCurrentPR(exerciseId, 'estimated_1rm');

  return {
    exerciseId,
    exerciseName: exerciseRow.name,
    maxWeight: maxWeight?.value ?? null,
    maxReps: maxReps?.value ?? null,
    maxVolume: maxVolume?.value ?? null,
    estimated1RM: e1rm?.value ?? null,
    totalSets: statsRow?.total_sets ?? 0,
    totalReps: statsRow?.total_reps ?? 0,
    totalVolume: statsRow?.total_volume ?? 0,
    workoutCount: statsRow?.workout_count ?? 0,
    lastPerformedAt: statsRow?.last_performed_at ?? null,
  };
}

export async function getExerciseHistory(
  exerciseId: string,
  limit: number = 20
): Promise<ExerciseHistory[]> {
  const db = await getDatabase();

  interface WorkoutRow {
    workout_id: string;
    started_at: number;
  }

  const workoutRows = await db.getAllAsync<WorkoutRow>(
    `SELECT DISTINCT w.id as workout_id, w.started_at
     FROM workouts w
     JOIN workout_exercises we ON w.id = we.workout_id
     WHERE we.exercise_id = ? AND w.completed_at IS NOT NULL
     ORDER BY w.started_at DESC
     LIMIT ?`,
    [exerciseId, limit]
  );

  const history: ExerciseHistory[] = [];

  for (const workout of workoutRows) {
    interface SetRow {
      set_number: number;
      weight: number | null;
      reps: number | null;
      rpe: number | null;
      is_pr: number;
    }

    const setRows = await db.getAllAsync<SetRow>(
      `SELECT s.set_number, s.weight, s.reps, s.rpe, s.is_pr
       FROM sets s
       JOIN workout_exercises we ON s.workout_exercise_id = we.id
       WHERE we.workout_id = ? AND we.exercise_id = ? AND s.is_warmup = 0
       ORDER BY s.set_number ASC`,
      [workout.workout_id, exerciseId]
    );

    let bestSet: ExerciseHistory['bestSet'] = null;
    let maxVolume = 0;

    for (const set of setRows) {
      if (set.weight && set.reps) {
        const volume = set.weight * set.reps;
        if (volume > maxVolume) {
          maxVolume = volume;
          bestSet = {
            weight: set.weight,
            reps: set.reps,
            volume,
          };
        }
      }
    }

    history.push({
      date: workout.started_at,
      workoutId: workout.workout_id,
      sets: setRows.map((s) => ({
        setNumber: s.set_number,
        weight: s.weight,
        reps: s.reps,
        rpe: s.rpe,
        isPR: s.is_pr === 1,
      })),
      bestSet,
    });
  }

  return history;
}

export async function getProgressData(
  exerciseId: string,
  dataType: 'weight' | 'volume' | 'e1rm',
  days: number = 90
): Promise<ProgressDataPoint[]> {
  const db = await getDatabase();
  const startDate = Date.now() - days * 24 * 60 * 60 * 1000;

  let query: string;
  
  if (dataType === 'weight') {
    query = `
      SELECT w.started_at as date, MAX(s.weight) as value
      FROM sets s
      JOIN workout_exercises we ON s.workout_exercise_id = we.id
      JOIN workouts w ON we.workout_id = w.id
      WHERE we.exercise_id = ? 
        AND w.completed_at IS NOT NULL
        AND w.started_at >= ?
        AND s.weight IS NOT NULL
        AND s.is_warmup = 0
      GROUP BY DATE(w.started_at / 1000, 'unixepoch')
      ORDER BY w.started_at ASC
    `;
  } else if (dataType === 'volume') {
    query = `
      SELECT w.started_at as date, SUM(s.weight * s.reps) as value
      FROM sets s
      JOIN workout_exercises we ON s.workout_exercise_id = we.id
      JOIN workouts w ON we.workout_id = w.id
      WHERE we.exercise_id = ? 
        AND w.completed_at IS NOT NULL
        AND w.started_at >= ?
        AND s.weight IS NOT NULL
        AND s.reps IS NOT NULL
        AND s.is_warmup = 0
      GROUP BY DATE(w.started_at / 1000, 'unixepoch')
      ORDER BY w.started_at ASC
    `;
  } else {
    query = `
      SELECT w.started_at as date, 
             MAX(s.weight * (36.0 / (37 - MIN(s.reps, 10)))) as value
      FROM sets s
      JOIN workout_exercises we ON s.workout_exercise_id = we.id
      JOIN workouts w ON we.workout_id = w.id
      WHERE we.exercise_id = ? 
        AND w.completed_at IS NOT NULL
        AND w.started_at >= ?
        AND s.weight IS NOT NULL
        AND s.reps IS NOT NULL
        AND s.reps > 0
        AND s.is_warmup = 0
      GROUP BY DATE(w.started_at / 1000, 'unixepoch')
      ORDER BY w.started_at ASC
    `;
  }

  const rows = await db.getAllAsync<{ date: number; value: number }>(query, [exerciseId, startDate]);
  
  return rows.map((r) => ({
    date: r.date,
    value: Math.round(r.value * 10) / 10,
  }));
}

export async function getWeeklyVolumeByMuscle(weeksBack: number = 0): Promise<WeeklyVolume> {
  const db = await getDatabase();
  
  const now = new Date();
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - now.getDay() - weeksBack * 7);
  weekStart.setHours(0, 0, 0, 0);
  
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 7);

  interface VolumeRow {
    muscle_group: string;
    volume: number;
    set_count: number;
  }

  const rows = await db.getAllAsync<VolumeRow>(
    `SELECT e.muscle_group, 
            SUM(s.weight * s.reps) as volume,
            COUNT(s.id) as set_count
     FROM sets s
     JOIN workout_exercises we ON s.workout_exercise_id = we.id
     JOIN workouts w ON we.workout_id = w.id
     JOIN exercises e ON we.exercise_id = e.id
     WHERE w.completed_at IS NOT NULL
       AND w.started_at >= ? AND w.started_at < ?
       AND s.weight IS NOT NULL
       AND s.reps IS NOT NULL
       AND s.is_warmup = 0
     GROUP BY e.muscle_group`,
    [weekStart.getTime(), weekEnd.getTime()]
  );

  const totalVolume = rows.reduce((sum, r) => sum + r.volume, 0);

  const muscleGroups: MuscleGroupVolume[] = rows.map((r) => ({
    muscleGroup: r.muscle_group,
    volume: r.volume,
    setCount: r.set_count,
    percentage: totalVolume > 0 ? (r.volume / totalVolume) * 100 : 0,
  }));

  return {
    weekStart: weekStart.getTime(),
    weekEnd: weekEnd.getTime(),
    muscleGroups,
    totalVolume,
  };
}

export async function getStreakData(): Promise<StreakData> {
  const db = await getDatabase();
  
  const now = Date.now();
  const oneDayMs = 24 * 60 * 60 * 1000;
  const oneWeekAgo = now - 7 * oneDayMs;
  const oneMonthAgo = now - 30 * oneDayMs;

  // Get all workout dates
  const workoutDates = await db.getAllAsync<{ date: string }>(
    `SELECT DATE(started_at / 1000, 'unixepoch') as date
     FROM workouts
     WHERE completed_at IS NOT NULL
     GROUP BY date
     ORDER BY date DESC`
  );

  // Calculate current streak
  let currentStreak = 0;
  let today = new Date();
  today.setHours(0, 0, 0, 0);
  
  for (let i = 0; i < 365; i++) {
    const checkDate = new Date(today);
    checkDate.setDate(today.getDate() - i);
    const dateStr = checkDate.toISOString().split('T')[0];
    
    const hasWorkout = workoutDates.some((w) => w.date === dateStr);
    
    if (i === 0 && !hasWorkout) {
      // No workout today, check if yesterday counts
      continue;
    }
    
    if (hasWorkout) {
      currentStreak++;
    } else if (currentStreak > 0) {
      break;
    }
  }

  // Calculate longest streak
  let longestStreak = 0;
  let tempStreak = 0;
  let lastDate: Date | null = null;

  for (const row of workoutDates.reverse()) {
    const date = new Date(row.date);
    
    if (!lastDate) {
      tempStreak = 1;
    } else {
      const daysDiff = Math.floor((date.getTime() - lastDate.getTime()) / oneDayMs);
      if (daysDiff === 1) {
        tempStreak++;
      } else {
        longestStreak = Math.max(longestStreak, tempStreak);
        tempStreak = 1;
      }
    }
    lastDate = date;
  }
  longestStreak = Math.max(longestStreak, tempStreak);

  // Get counts
  const totalResult = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM workouts WHERE completed_at IS NOT NULL'
  );

  const weekResult = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM workouts WHERE completed_at IS NOT NULL AND started_at >= ?',
    [oneWeekAgo]
  );

  const monthResult = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM workouts WHERE completed_at IS NOT NULL AND started_at >= ?',
    [oneMonthAgo]
  );

  return {
    currentStreak,
    longestStreak,
    totalWorkouts: totalResult?.count ?? 0,
    thisWeekWorkouts: weekResult?.count ?? 0,
    thisMonthWorkouts: monthResult?.count ?? 0,
  };
}

export async function getAllPRs(): Promise<(PersonalRecord & { exerciseName: string })[]> {
  const db = await getDatabase();
  
  interface PRRow extends PersonalRecordDB {
    exercise_name: string;
  }

  const rows = await db.getAllAsync<PRRow>(
    `SELECT pr.*, e.name as exercise_name
     FROM personal_records pr
     JOIN exercises e ON pr.exercise_id = e.id
     ORDER BY pr.achieved_at DESC`
  );

  return rows.map((row) => ({
    ...mapPR(row),
    exerciseName: row.exercise_name,
  }));
}
