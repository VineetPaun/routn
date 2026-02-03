import { getDatabase, withTransaction } from '../client';
import { v4 as uuid } from 'uuid';
import type {
  Workout,
  WorkoutDB,
  WorkoutExercise,
  WorkoutExerciseDB,
  SetData,
  SetDB,
  WorkoutSummary,
  ActiveWorkout,
  ActiveWorkoutExercise,
} from '@/types';

function mapSet(row: SetDB): SetData {
  return {
    id: row.id,
    workoutExerciseId: row.workout_exercise_id,
    setNumber: row.set_number,
    weight: row.weight,
    reps: row.reps,
    rpe: row.rpe,
    isWarmup: row.is_warmup === 1,
    isPR: row.is_pr === 1,
    completedAt: row.completed_at,
    notes: row.notes,
  };
}

function mapWorkoutExercise(row: WorkoutExerciseDB, sets: SetData[]): WorkoutExercise {
  return {
    id: row.id,
    workoutId: row.workout_id,
    exerciseId: row.exercise_id,
    position: row.position,
    notes: row.notes,
    sets,
  };
}

export async function createWorkout(routineId?: string, name?: string): Promise<string> {
  const db = await getDatabase();
  const id = uuid();
  const now = Date.now();

  await db.runAsync(
    `INSERT INTO workouts (id, routine_id, name, started_at, completed_at, duration_seconds, notes, tags)
     VALUES (?, ?, ?, ?, NULL, NULL, NULL, '[]')`,
    [id, routineId ?? null, name ?? null, now]
  );

  return id;
}

export async function getWorkoutById(id: string): Promise<Workout | null> {
  const db = await getDatabase();

  const workoutRow = await db.getFirstAsync<WorkoutDB>(
    'SELECT * FROM workouts WHERE id = ?',
    [id]
  );

  if (!workoutRow) return null;

  const exerciseRows = await db.getAllAsync<WorkoutExerciseDB>(
    'SELECT * FROM workout_exercises WHERE workout_id = ? ORDER BY position ASC',
    [id]
  );

  const exercises: WorkoutExercise[] = [];
  
  for (const exerciseRow of exerciseRows) {
    const setRows = await db.getAllAsync<SetDB>(
      'SELECT * FROM sets WHERE workout_exercise_id = ? ORDER BY set_number ASC',
      [exerciseRow.id]
    );
    
    exercises.push(mapWorkoutExercise(exerciseRow, setRows.map(mapSet)));
  }

  return {
    id: workoutRow.id,
    routineId: workoutRow.routine_id,
    name: workoutRow.name,
    startedAt: workoutRow.started_at,
    completedAt: workoutRow.completed_at,
    durationSeconds: workoutRow.duration_seconds,
    notes: workoutRow.notes,
    tags: workoutRow.tags ? JSON.parse(workoutRow.tags) : [],
    exercises,
  };
}

export async function getActiveWorkout(id: string): Promise<ActiveWorkout | null> {
  const db = await getDatabase();

  const workoutRow = await db.getFirstAsync<WorkoutDB>(
    'SELECT * FROM workouts WHERE id = ?',
    [id]
  );

  if (!workoutRow) return null;

  interface ExerciseWithDetails extends WorkoutExerciseDB {
    exercise_name: string;
    muscle_group: string;
  }

  const exerciseRows = await db.getAllAsync<ExerciseWithDetails>(
    `SELECT we.*, e.name as exercise_name, e.muscle_group
     FROM workout_exercises we
     JOIN exercises e ON we.exercise_id = e.id
     WHERE we.workout_id = ?
     ORDER BY we.position ASC`,
    [id]
  );

  const exercises: ActiveWorkoutExercise[] = [];
  
  for (const exerciseRow of exerciseRows) {
    const setRows = await db.getAllAsync<SetDB>(
      'SELECT * FROM sets WHERE workout_exercise_id = ? ORDER BY set_number ASC',
      [exerciseRow.id]
    );
    
    exercises.push({
      id: exerciseRow.id,
      workoutId: exerciseRow.workout_id,
      exerciseId: exerciseRow.exercise_id,
      position: exerciseRow.position,
      notes: exerciseRow.notes,
      sets: setRows.map(mapSet),
      exerciseName: exerciseRow.exercise_name,
      muscleGroup: exerciseRow.muscle_group,
    });
  }

  return {
    id: workoutRow.id,
    routineId: workoutRow.routine_id,
    name: workoutRow.name,
    startedAt: workoutRow.started_at,
    notes: workoutRow.notes,
    tags: workoutRow.tags ? JSON.parse(workoutRow.tags) : [],
    exercises,
  };
}

export async function addExerciseToWorkout(
  workoutId: string,
  exerciseId: string
): Promise<string> {
  const db = await getDatabase();
  const id = uuid();

  // Get next position
  const result = await db.getFirstAsync<{ maxPos: number | null }>(
    'SELECT MAX(position) as maxPos FROM workout_exercises WHERE workout_id = ?',
    [workoutId]
  );
  const position = (result?.maxPos ?? -1) + 1;

  await db.runAsync(
    `INSERT INTO workout_exercises (id, workout_id, exercise_id, position, notes)
     VALUES (?, ?, ?, ?, NULL)`,
    [id, workoutId, exerciseId, position]
  );

  return id;
}

export async function removeExerciseFromWorkout(workoutExerciseId: string): Promise<void> {
  const db = await getDatabase();
  
  // Delete sets first (cascade should handle this, but being explicit)
  await db.runAsync('DELETE FROM sets WHERE workout_exercise_id = ?', [workoutExerciseId]);
  await db.runAsync('DELETE FROM workout_exercises WHERE id = ?', [workoutExerciseId]);
}

export async function addSet(workoutExerciseId: string, data: Partial<SetData>): Promise<string> {
  const db = await getDatabase();
  const id = uuid();

  // Get next set number
  const result = await db.getFirstAsync<{ maxNum: number | null }>(
    'SELECT MAX(set_number) as maxNum FROM sets WHERE workout_exercise_id = ?',
    [workoutExerciseId]
  );
  const setNumber = (result?.maxNum ?? 0) + 1;

  await db.runAsync(
    `INSERT INTO sets (id, workout_exercise_id, set_number, weight, reps, rpe, is_warmup, is_pr, completed_at, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      workoutExerciseId,
      setNumber,
      data.weight ?? null,
      data.reps ?? null,
      data.rpe ?? null,
      data.isWarmup ? 1 : 0,
      data.isPR ? 1 : 0,
      data.completedAt ?? null,
      data.notes ?? null,
    ]
  );

  return id;
}

export async function updateSet(setId: string, data: Partial<SetData>): Promise<void> {
  const db = await getDatabase();
  
  const updates: string[] = [];
  const values: (string | number | null)[] = [];

  if (data.weight !== undefined) {
    updates.push('weight = ?');
    values.push(data.weight);
  }
  if (data.reps !== undefined) {
    updates.push('reps = ?');
    values.push(data.reps);
  }
  if (data.rpe !== undefined) {
    updates.push('rpe = ?');
    values.push(data.rpe);
  }
  if (data.isWarmup !== undefined) {
    updates.push('is_warmup = ?');
    values.push(data.isWarmup ? 1 : 0);
  }
  if (data.isPR !== undefined) {
    updates.push('is_pr = ?');
    values.push(data.isPR ? 1 : 0);
  }
  if (data.completedAt !== undefined) {
    updates.push('completed_at = ?');
    values.push(data.completedAt);
  }
  if (data.notes !== undefined) {
    updates.push('notes = ?');
    values.push(data.notes);
  }

  if (updates.length === 0) return;

  values.push(setId);

  await db.runAsync(
    `UPDATE sets SET ${updates.join(', ')} WHERE id = ?`,
    values
  );
}

export async function deleteSet(setId: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM sets WHERE id = ?', [setId]);
}

export async function completeWorkout(workoutId: string, notes?: string): Promise<void> {
  const db = await getDatabase();
  const now = Date.now();

  const workout = await db.getFirstAsync<WorkoutDB>(
    'SELECT started_at FROM workouts WHERE id = ?',
    [workoutId]
  );

  if (!workout) throw new Error('Workout not found');

  const durationSeconds = Math.floor((now - workout.started_at) / 1000);

  await db.runAsync(
    `UPDATE workouts SET completed_at = ?, duration_seconds = ?, notes = ? WHERE id = ?`,
    [now, durationSeconds, notes ?? null, workoutId]
  );
}

export async function deleteWorkout(workoutId: string): Promise<void> {
  const db = await getDatabase();
  
  await withTransaction(async (tx) => {
    // Get all workout_exercise ids
    const exerciseRows = await tx.getAllAsync<{ id: string }>(
      'SELECT id FROM workout_exercises WHERE workout_id = ?',
      [workoutId]
    );

    // Delete all sets
    for (const row of exerciseRows) {
      await tx.runAsync('DELETE FROM sets WHERE workout_exercise_id = ?', [row.id]);
    }

    // Delete workout exercises
    await tx.runAsync('DELETE FROM workout_exercises WHERE workout_id = ?', [workoutId]);

    // Delete workout
    await tx.runAsync('DELETE FROM workouts WHERE id = ?', [workoutId]);
  });
}

export async function updateWorkoutNotes(workoutId: string, notes: string | null): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('UPDATE workouts SET notes = ? WHERE id = ?', [notes, workoutId]);
}

export async function updateWorkoutTags(workoutId: string, tags: string[]): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'UPDATE workouts SET tags = ? WHERE id = ?',
    [JSON.stringify(tags), workoutId]
  );
}

export async function updateWorkoutExerciseNotes(
  workoutExerciseId: string,
  notes: string | null
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'UPDATE workout_exercises SET notes = ? WHERE id = ?',
    [notes, workoutExerciseId]
  );
}

export async function getAllWorkouts(): Promise<Workout[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ id: string }>(
    'SELECT id FROM workouts ORDER BY started_at ASC'
  );

  const workouts: Workout[] = [];
  for (const row of rows) {
    const workout = await getWorkoutById(row.id);
    if (workout) workouts.push(workout);
  }

  return workouts;
}

export async function getRecentWorkouts(limit: number = 20): Promise<WorkoutSummary[]> {
  const db = await getDatabase();

  interface WorkoutSummaryRow {
    id: string;
    name: string | null;
    started_at: number;
    completed_at: number | null;
    duration_seconds: number | null;
    exercise_count: number;
    total_sets: number;
    has_pr: number;
  }

  const rows = await db.getAllAsync<WorkoutSummaryRow>(
    `SELECT 
      w.id,
      w.name,
      w.started_at,
      w.completed_at,
      w.duration_seconds,
      COUNT(DISTINCT we.id) as exercise_count,
      COUNT(s.id) as total_sets,
      MAX(s.is_pr) as has_pr
     FROM workouts w
     LEFT JOIN workout_exercises we ON w.id = we.workout_id
     LEFT JOIN sets s ON we.id = s.workout_exercise_id
     WHERE w.completed_at IS NOT NULL
     GROUP BY w.id
     ORDER BY w.started_at DESC
     LIMIT ?`,
    [limit]
  );

  // Calculate volume for each workout
  const summaries: WorkoutSummary[] = [];
  
  for (const row of rows) {
    const volumeResult = await db.getFirstAsync<{ total_volume: number | null }>(
      `SELECT SUM(s.weight * s.reps) as total_volume
       FROM sets s
       JOIN workout_exercises we ON s.workout_exercise_id = we.id
       WHERE we.workout_id = ? AND s.weight IS NOT NULL AND s.reps IS NOT NULL`,
      [row.id]
    );

    summaries.push({
      id: row.id,
      name: row.name,
      startedAt: row.started_at,
      completedAt: row.completed_at,
      durationSeconds: row.duration_seconds,
      exerciseCount: row.exercise_count,
      totalSets: row.total_sets,
      totalVolume: volumeResult?.total_volume ?? 0,
      hasPR: row.has_pr === 1,
    });
  }

  return summaries;
}

export async function getIncompleteWorkout(): Promise<string | null> {
  const db = await getDatabase();
  
  const result = await db.getFirstAsync<{ id: string }>(
    'SELECT id FROM workouts WHERE completed_at IS NULL ORDER BY started_at DESC LIMIT 1'
  );

  return result?.id ?? null;
}

export async function getWorkoutsInRange(
  startDate: number,
  endDate: number
): Promise<WorkoutSummary[]> {
  const db = await getDatabase();

  interface WorkoutSummaryRow {
    id: string;
    name: string | null;
    started_at: number;
    completed_at: number | null;
    duration_seconds: number | null;
    exercise_count: number;
    total_sets: number;
    has_pr: number;
  }

  const rows = await db.getAllAsync<WorkoutSummaryRow>(
    `SELECT 
      w.id,
      w.name,
      w.started_at,
      w.completed_at,
      w.duration_seconds,
      COUNT(DISTINCT we.id) as exercise_count,
      COUNT(s.id) as total_sets,
      MAX(s.is_pr) as has_pr
     FROM workouts w
     LEFT JOIN workout_exercises we ON w.id = we.workout_id
     LEFT JOIN sets s ON we.id = s.workout_exercise_id
     WHERE w.completed_at IS NOT NULL
       AND w.started_at >= ? AND w.started_at <= ?
     GROUP BY w.id
     ORDER BY w.started_at DESC`,
    [startDate, endDate]
  );

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    startedAt: row.started_at,
    completedAt: row.completed_at,
    durationSeconds: row.duration_seconds,
    exerciseCount: row.exercise_count,
    totalSets: row.total_sets,
    totalVolume: 0, // Will be calculated separately if needed
    hasPR: row.has_pr === 1,
  }));
}

export async function getLastWorkoutForExercise(
  exerciseId: string
): Promise<{ weight: number; reps: number; sets: number } | null> {
  const db = await getDatabase();

  interface LastSetRow {
    weight: number | null;
    reps: number | null;
  }

  const rows = await db.getAllAsync<LastSetRow>(
    `SELECT s.weight, s.reps
     FROM sets s
     JOIN workout_exercises we ON s.workout_exercise_id = we.id
     JOIN workouts w ON we.workout_id = w.id
     WHERE we.exercise_id = ?
       AND w.completed_at IS NOT NULL
       AND s.is_warmup = 0
     ORDER BY w.started_at DESC, s.set_number ASC
     LIMIT 10`,
    [exerciseId]
  );

  if (rows.length === 0) return null;

  // Find the first non-null weight and reps
  const validSet = rows.find((r) => r.weight !== null && r.reps !== null);
  
  if (!validSet || validSet.weight === null || validSet.reps === null) {
    return null;
  }

  return {
    weight: validSet.weight,
    reps: validSet.reps,
    sets: rows.filter((r) => r.weight !== null).length,
  };
}
