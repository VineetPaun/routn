import * as SQLite from 'expo-sqlite';
import { CREATE_TABLES_SQL, CREATE_INDEXES_SQL, SCHEMA_VERSION } from './schema';
import { seedExercises } from './seed';

const DATABASE_NAME = 'routn.db';

let dbInstance: SQLite.SQLiteDatabase | null = null;

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (dbInstance) {
    return dbInstance;
  }

  dbInstance = await SQLite.openDatabaseAsync(DATABASE_NAME);
  
  // Enable foreign keys
  await dbInstance.execAsync('PRAGMA foreign_keys = ON;');
  
  return dbInstance;
}

export async function initializeDatabase(): Promise<void> {
  const db = await getDatabase();
  
  // Check current schema version
  const currentVersion = await getSchemaVersion(db);
  
  if (currentVersion === 0) {
    // Fresh install - create all tables
    await db.execAsync(CREATE_TABLES_SQL);
    await db.execAsync(CREATE_INDEXES_SQL);
    await setSchemaVersion(db, SCHEMA_VERSION);
    
    // Seed exercise library
    await seedExercises(db);
  } else if (currentVersion < SCHEMA_VERSION) {
    // Run migrations
    await runMigrations(db, currentVersion, SCHEMA_VERSION);
  }

  // Ensure exercise library exists (handles failed seed on first run)
  try {
    const result = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) as count FROM exercises'
    );
    if (!result?.count) {
      await seedExercises(db);
    }
  } catch (error) {
    // If table is missing for any reason, recreate schema and seed
    await db.execAsync(CREATE_TABLES_SQL);
    await db.execAsync(CREATE_INDEXES_SQL);
    await setSchemaVersion(db, SCHEMA_VERSION);
    await seedExercises(db);
  }
}

async function getSchemaVersion(db: SQLite.SQLiteDatabase): Promise<number> {
  try {
    const result = await db.getFirstAsync<{ value: string }>(
      "SELECT value FROM app_metadata WHERE key = 'schema_version'"
    );
    return result ? parseInt(result.value, 10) : 0;
  } catch {
    // Table doesn't exist yet
    return 0;
  }
}

async function setSchemaVersion(db: SQLite.SQLiteDatabase, version: number): Promise<void> {
  await db.runAsync(
    `INSERT OR REPLACE INTO app_metadata (key, value) VALUES ('schema_version', ?)`,
    [version.toString()]
  );
}

async function runMigrations(
  db: SQLite.SQLiteDatabase,
  fromVersion: number,
  toVersion: number
): Promise<void> {
  // Add migration logic here as schema evolves
  // For now, we only have version 1
  
  for (let version = fromVersion + 1; version <= toVersion; version++) {
    switch (version) {
      case 1:
        // Initial schema - nothing to migrate
        break;
      // Add future migrations here
      // case 2:
      //   await migrateToV2(db);
      //   break;
    }
  }
  
  await setSchemaVersion(db, toVersion);
}

export async function clearAllData(options: { reseedExercises?: boolean } = {}): Promise<void> {
  const db = await getDatabase();

  await db.execAsync(`
    DELETE FROM personal_records;
    DELETE FROM sets;
    DELETE FROM workout_exercises;
    DELETE FROM workouts;
    DELETE FROM routine_exercises;
    DELETE FROM routines;
    DELETE FROM exercises;
  `);

  if (options.reseedExercises) {
    await seedExercises(db);
  }
}

export async function resetDatabase(): Promise<void> {
  await clearAllData({ reseedExercises: true });
}

export async function closeDatabase(): Promise<void> {
  if (dbInstance) {
    await dbInstance.closeAsync();
    dbInstance = null;
  }
}

// Transaction helper
export async function withTransaction<T>(
  operation: (db: SQLite.SQLiteDatabase) => Promise<T>
): Promise<T> {
  const db = await getDatabase();
  
  await db.execAsync('BEGIN TRANSACTION');
  
  try {
    const result = await operation(db);
    await db.execAsync('COMMIT');
    return result;
  } catch (error) {
    await db.execAsync('ROLLBACK');
    throw error;
  }
}
