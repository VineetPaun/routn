import { getDatabase } from '../client';
import { v4 as uuid } from 'uuid';
import type { Exercise, ExerciseDB, MuscleGroup } from '@/types';

function mapExercise(row: ExerciseDB): Exercise {
  return {
    id: row.id,
    name: row.name,
    muscleGroup: row.muscle_group as MuscleGroup,
    secondaryMuscles: row.secondary_muscles ? JSON.parse(row.secondary_muscles) : [],
    category: row.category as Exercise['category'],
    equipment: row.equipment as Exercise['equipment'],
    isCustom: row.is_custom === 1,
    isFavorite: row.is_favorite === 1,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function getAllExercises(): Promise<Exercise[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<ExerciseDB>(
    'SELECT * FROM exercises ORDER BY name ASC'
  );
  return rows.map(mapExercise);
}

export async function getExercisesByMuscleGroup(muscleGroup: MuscleGroup): Promise<Exercise[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<ExerciseDB>(
    'SELECT * FROM exercises WHERE muscle_group = ? ORDER BY name ASC',
    [muscleGroup]
  );
  return rows.map(mapExercise);
}

export async function getFavoriteExercises(): Promise<Exercise[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<ExerciseDB>(
    'SELECT * FROM exercises WHERE is_favorite = 1 ORDER BY name ASC'
  );
  return rows.map(mapExercise);
}

export async function getCustomExercises(): Promise<Exercise[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<ExerciseDB>(
    'SELECT * FROM exercises WHERE is_custom = 1 ORDER BY name ASC'
  );
  return rows.map(mapExercise);
}

export async function getExerciseById(id: string): Promise<Exercise | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<ExerciseDB>(
    'SELECT * FROM exercises WHERE id = ?',
    [id]
  );
  return row ? mapExercise(row) : null;
}

export async function searchExercises(query: string): Promise<Exercise[]> {
  const db = await getDatabase();
  const searchTerm = `%${query}%`;
  const rows = await db.getAllAsync<ExerciseDB>(
    'SELECT * FROM exercises WHERE name LIKE ? ORDER BY name ASC',
    [searchTerm]
  );
  return rows.map(mapExercise);
}

export async function createExercise(
  data: Omit<Exercise, 'id' | 'createdAt' | 'updatedAt' | 'isCustom'>
): Promise<Exercise> {
  const db = await getDatabase();
  const now = Date.now();
  const id = uuid();

  await db.runAsync(
    `INSERT INTO exercises (id, name, muscle_group, secondary_muscles, category, equipment, is_custom, is_favorite, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?)`,
    [
      id,
      data.name,
      data.muscleGroup,
      JSON.stringify(data.secondaryMuscles),
      data.category,
      data.equipment,
      data.isFavorite ? 1 : 0,
      data.notes,
      now,
      now,
    ]
  );

  return {
    ...data,
    id,
    isCustom: true,
    createdAt: now,
    updatedAt: now,
  };
}

export async function updateExercise(
  id: string,
  data: Partial<Omit<Exercise, 'id' | 'createdAt' | 'updatedAt' | 'isCustom'>>
): Promise<void> {
  const db = await getDatabase();
  const now = Date.now();
  
  const updates: string[] = ['updated_at = ?'];
  const values: (string | number | null)[] = [now];

  if (data.name !== undefined) {
    updates.push('name = ?');
    values.push(data.name);
  }
  if (data.muscleGroup !== undefined) {
    updates.push('muscle_group = ?');
    values.push(data.muscleGroup);
  }
  if (data.secondaryMuscles !== undefined) {
    updates.push('secondary_muscles = ?');
    values.push(JSON.stringify(data.secondaryMuscles));
  }
  if (data.category !== undefined) {
    updates.push('category = ?');
    values.push(data.category);
  }
  if (data.equipment !== undefined) {
    updates.push('equipment = ?');
    values.push(data.equipment);
  }
  if (data.isFavorite !== undefined) {
    updates.push('is_favorite = ?');
    values.push(data.isFavorite ? 1 : 0);
  }
  if (data.notes !== undefined) {
    updates.push('notes = ?');
    values.push(data.notes);
  }

  values.push(id);

  await db.runAsync(
    `UPDATE exercises SET ${updates.join(', ')} WHERE id = ?`,
    values
  );
}

export async function toggleFavorite(id: string): Promise<boolean> {
  const db = await getDatabase();
  const exercise = await getExerciseById(id);
  
  if (!exercise) {
    throw new Error('Exercise not found');
  }

  const newValue = !exercise.isFavorite;
  
  await db.runAsync(
    'UPDATE exercises SET is_favorite = ?, updated_at = ? WHERE id = ?',
    [newValue ? 1 : 0, Date.now(), id]
  );

  return newValue;
}

export async function deleteExercise(id: string): Promise<void> {
  const db = await getDatabase();
  
  // Only allow deleting custom exercises
  const exercise = await getExerciseById(id);
  if (!exercise?.isCustom) {
    throw new Error('Cannot delete built-in exercises');
  }

  await db.runAsync('DELETE FROM exercises WHERE id = ?', [id]);
}

export async function getExerciseCount(): Promise<number> {
  const db = await getDatabase();
  const result = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM exercises'
  );
  return result?.count ?? 0;
}
