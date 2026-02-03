import { getDatabase } from '../client';
import { v4 as uuid } from 'uuid';
import type {
  Routine,
  RoutineDB,
  RoutineExercise,
  RoutineExerciseDB,
  RoutineSummary,
} from '@/types';

function mapRoutineExercise(row: RoutineExerciseDB & { exercise_name?: string; muscle_group?: string }): RoutineExercise {
  return {
    id: row.id,
    routineId: row.routine_id,
    exerciseId: row.exercise_id,
    position: row.position,
    defaultSets: row.default_sets,
    defaultReps: row.default_reps,
    defaultWeight: row.default_weight,
    notes: row.notes,
    exerciseName: row.exercise_name,
    muscleGroup: row.muscle_group,
  };
}

export async function getAllRoutines(): Promise<RoutineSummary[]> {
  const db = await getDatabase();

  interface RoutineSummaryRow {
    id: string;
    name: string;
    description: string | null;
    exercise_count: number;
    last_used_at: number | null;
  }

  const rows = await db.getAllAsync<RoutineSummaryRow>(
    `SELECT 
      r.id,
      r.name,
      r.description,
      COUNT(re.id) as exercise_count,
      (SELECT MAX(w.started_at) FROM workouts w WHERE w.routine_id = r.id) as last_used_at
     FROM routines r
     LEFT JOIN routine_exercises re ON r.id = re.routine_id
     GROUP BY r.id
     ORDER BY r.updated_at DESC`
  );

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    description: row.description,
    exerciseCount: row.exercise_count,
    lastUsedAt: row.last_used_at,
  }));
}

export async function getAllRoutinesDetailed(): Promise<Routine[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ id: string }>(
    'SELECT id FROM routines ORDER BY updated_at DESC'
  );

  const routines: Routine[] = [];
  for (const row of rows) {
    const routine = await getRoutineById(row.id);
    if (routine) routines.push(routine);
  }

  return routines;
}

export async function getRoutineById(id: string): Promise<Routine | null> {
  const db = await getDatabase();

  const routineRow = await db.getFirstAsync<RoutineDB>(
    'SELECT * FROM routines WHERE id = ?',
    [id]
  );

  if (!routineRow) return null;

  interface ExerciseRow extends RoutineExerciseDB {
    exercise_name: string;
    muscle_group: string;
  }

  const exerciseRows = await db.getAllAsync<ExerciseRow>(
    `SELECT re.*, e.name as exercise_name, e.muscle_group
     FROM routine_exercises re
     JOIN exercises e ON re.exercise_id = e.id
     WHERE re.routine_id = ?
     ORDER BY re.position ASC`,
    [id]
  );

  return {
    id: routineRow.id,
    name: routineRow.name,
    description: routineRow.description,
    exerciseOrder: JSON.parse(routineRow.exercise_order),
    exercises: exerciseRows.map(mapRoutineExercise),
    createdAt: routineRow.created_at,
    updatedAt: routineRow.updated_at,
  };
}

export async function createRoutine(name: string, description?: string): Promise<string> {
  const db = await getDatabase();
  const id = uuid();
  const now = Date.now();

  await db.runAsync(
    `INSERT INTO routines (id, name, description, exercise_order, created_at, updated_at)
     VALUES (?, ?, ?, '[]', ?, ?)`,
    [id, name, description ?? null, now, now]
  );

  return id;
}

export async function updateRoutine(
  id: string,
  data: { name?: string; description?: string | null }
): Promise<void> {
  const db = await getDatabase();
  const now = Date.now();
  
  const updates: string[] = ['updated_at = ?'];
  const values: (string | number | null)[] = [now];

  if (data.name !== undefined) {
    updates.push('name = ?');
    values.push(data.name);
  }
  if (data.description !== undefined) {
    updates.push('description = ?');
    values.push(data.description);
  }

  values.push(id);

  await db.runAsync(
    `UPDATE routines SET ${updates.join(', ')} WHERE id = ?`,
    values
  );
}

export async function deleteRoutine(id: string): Promise<void> {
  const db = await getDatabase();
  
  await db.runAsync('DELETE FROM routine_exercises WHERE routine_id = ?', [id]);
  await db.runAsync('DELETE FROM routines WHERE id = ?', [id]);
}

export async function addExerciseToRoutine(
  routineId: string,
  exerciseId: string,
  defaults?: { sets?: number; reps?: number; weight?: number }
): Promise<string> {
  const db = await getDatabase();
  const id = uuid();
  const now = Date.now();

  // Get next position
  const result = await db.getFirstAsync<{ maxPos: number | null }>(
    'SELECT MAX(position) as maxPos FROM routine_exercises WHERE routine_id = ?',
    [routineId]
  );
  const position = (result?.maxPos ?? -1) + 1;

  await db.runAsync(
    `INSERT INTO routine_exercises (id, routine_id, exercise_id, position, default_sets, default_reps, default_weight, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, NULL)`,
    [
      id,
      routineId,
      exerciseId,
      position,
      defaults?.sets ?? 3,
      defaults?.reps ?? null,
      defaults?.weight ?? null,
    ]
  );

  // Update exercise order
  const routine = await getRoutineById(routineId);
  if (routine) {
    const newOrder = [...routine.exerciseOrder, id];
    await db.runAsync(
      'UPDATE routines SET exercise_order = ?, updated_at = ? WHERE id = ?',
      [JSON.stringify(newOrder), now, routineId]
    );
  }

  return id;
}

export async function removeExerciseFromRoutine(routineExerciseId: string): Promise<void> {
  const db = await getDatabase();
  const now = Date.now();

  // Get the routine ID first
  const row = await db.getFirstAsync<{ routine_id: string }>(
    'SELECT routine_id FROM routine_exercises WHERE id = ?',
    [routineExerciseId]
  );

  if (!row) return;

  await db.runAsync('DELETE FROM routine_exercises WHERE id = ?', [routineExerciseId]);

  // Update exercise order
  const routine = await getRoutineById(row.routine_id);
  if (routine) {
    const newOrder = routine.exerciseOrder.filter((id) => id !== routineExerciseId);
    await db.runAsync(
      'UPDATE routines SET exercise_order = ?, updated_at = ? WHERE id = ?',
      [JSON.stringify(newOrder), now, row.routine_id]
    );
  }
}

export async function updateRoutineExercise(
  id: string,
  data: { defaultSets?: number; defaultReps?: number | null; defaultWeight?: number | null; notes?: string | null }
): Promise<void> {
  const db = await getDatabase();
  
  const updates: string[] = [];
  const values: (string | number | null)[] = [];

  if (data.defaultSets !== undefined) {
    updates.push('default_sets = ?');
    values.push(data.defaultSets);
  }
  if (data.defaultReps !== undefined) {
    updates.push('default_reps = ?');
    values.push(data.defaultReps);
  }
  if (data.defaultWeight !== undefined) {
    updates.push('default_weight = ?');
    values.push(data.defaultWeight);
  }
  if (data.notes !== undefined) {
    updates.push('notes = ?');
    values.push(data.notes);
  }

  if (updates.length === 0) return;

  values.push(id);

  await db.runAsync(
    `UPDATE routine_exercises SET ${updates.join(', ')} WHERE id = ?`,
    values
  );
}

export async function reorderRoutineExercises(
  routineId: string,
  exerciseOrder: string[]
): Promise<void> {
  const db = await getDatabase();
  const now = Date.now();

  // Update positions based on new order
  for (let i = 0; i < exerciseOrder.length; i++) {
    await db.runAsync(
      'UPDATE routine_exercises SET position = ? WHERE id = ?',
      [i, exerciseOrder[i]]
    );
  }

  // Update routine's exercise_order
  await db.runAsync(
    'UPDATE routines SET exercise_order = ?, updated_at = ? WHERE id = ?',
    [JSON.stringify(exerciseOrder), now, routineId]
  );
}

export async function duplicateRoutine(id: string, newName: string): Promise<string> {
  const db = await getDatabase();
  const routine = await getRoutineById(id);
  
  if (!routine) throw new Error('Routine not found');

  const newId = await createRoutine(newName, routine.description ?? undefined);

  // Copy all exercises
  for (const exercise of routine.exercises) {
    await addExerciseToRoutine(newId, exercise.exerciseId, {
      sets: exercise.defaultSets,
      reps: exercise.defaultReps ?? undefined,
      weight: exercise.defaultWeight ?? undefined,
    });
  }

  return newId;
}
