import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, Switch, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Paths, File } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { Card, Button, ListItem } from '@/components/ui';
import { colors, fontSize, spacing, borderRadius } from '@/constants/theme';
import { useSettingsStore } from '@/store';
import * as db from '@/db';
import { convertWeight } from '@/utils';

export default function SettingsScreen() {
  const {
    units,
    restTimerEnabled,
    restTimerDuration,
    autoStartRestTimer,
    gymModeEnabled,
    vibrateOnTimerEnd,
    setUnits,
    setRestTimer,
    setAutoStartRestTimer,
    setGymMode,
    setVibrateOnTimerEnd,
  } = useSettingsStore();
  const [isExporting, setIsExporting] = useState(false);

  const handleExportJSON = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const [workouts, exercises, routines, personalRecords] = await Promise.all([
        db.getAllWorkouts(),
        db.getAllExercises(),
        db.getAllRoutinesDetailed(),
        db.getAllPersonalRecords(),
      ]);

      const exportData = {
        version: 1,
        exportedAt: new Date().toISOString(),
        workouts,
        exercises,
        routines,
        personalRecords,
      };

      const fileName = `routn_backup_${new Date().toISOString().split('T')[0]}.json`;
      const file = new File(Paths.document, fileName);
      
      await file.write(JSON.stringify(exportData, null, 2));

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(file.uri, {
          mimeType: 'application/json',
          dialogTitle: 'Export ROUTN Data',
        });
      }
    } catch (error) {
      console.error('Export JSON failed:', error);
      Alert.alert('Export Failed', 'Failed to export data. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportCSV = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const workouts = await db.getAllWorkouts();
      
      // Create CSV header
      const weightUnit = units === 'lbs' ? 'lbs' : 'kg';
      let csv = `Date,Workout Name,Exercise,Set,Weight (${weightUnit}),Reps,RPE,Notes\n`;
      
      for (const workout of workouts) {
        const date = new Date(workout.startedAt).toLocaleDateString();
        const workoutName = workout.name || 'Workout';

        for (const exercise of workout.exercises) {
          const exerciseData = await db.getExerciseById(exercise.exerciseId);
          const exerciseName = exerciseData?.name || 'Unknown';

          for (const set of exercise.sets) {
            const weightValue =
              set.weight !== null
                ? Math.round(convertWeight(set.weight, 'kg', units) * 10) / 10
                : '';
            csv += `${date},${workoutName},${exerciseName},${set.setNumber},${weightValue},${set.reps || ''},${set.rpe || ''},${set.notes || ''}\n`;
          }
        }
      }

      const fileName = `routn_export_${new Date().toISOString().split('T')[0]}.csv`;
      const file = new File(Paths.document, fileName);
      
      await file.write(csv);

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(file.uri, {
          mimeType: 'text/csv',
          dialogTitle: 'Export ROUTN Data',
        });
      }
    } catch (error) {
      console.error('Export CSV failed:', error);
      Alert.alert('Export Failed', 'Failed to export data. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleImport = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/json',
      });

      if (result.canceled) return;

      const fileUri = result.assets[0].uri;
      const file = new File(fileUri);
      const content = await file.text();
      const data = JSON.parse(content);

      if (!data || data.version !== 1) {
        Alert.alert('Import Failed', 'Unsupported backup format.');
        return;
      }

      const workoutCount = Array.isArray(data.workouts) ? data.workouts.length : 0;
      const routineCount = Array.isArray(data.routines) ? data.routines.length : 0;
      const exerciseCount = Array.isArray(data.exercises) ? data.exercises.length : 0;

      Alert.alert(
        'Import Backup',
        `This will replace your current data with ${workoutCount} workouts, ${routineCount} routines, and ${exerciseCount} exercises.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Replace',
            style: 'destructive',
            onPress: async () => {
              setIsExporting(true);
              try {
                await db.withTransaction(async (tx) => {
                  await tx.execAsync(`
                    DELETE FROM personal_records;
                    DELETE FROM sets;
                    DELETE FROM workout_exercises;
                    DELETE FROM workouts;
                    DELETE FROM routine_exercises;
                    DELETE FROM routines;
                    DELETE FROM exercises;
                  `);

                  if (Array.isArray(data.exercises)) {
                    for (const exercise of data.exercises) {
                      await tx.runAsync(
                        `INSERT OR REPLACE INTO exercises
                          (id, name, muscle_group, secondary_muscles, category, equipment, is_custom, is_favorite, notes, created_at, updated_at)
                         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                        [
                          exercise.id,
                          exercise.name,
                          exercise.muscleGroup,
                          JSON.stringify(exercise.secondaryMuscles || []),
                          exercise.category,
                          exercise.equipment,
                          exercise.isCustom ? 1 : 0,
                          exercise.isFavorite ? 1 : 0,
                          exercise.notes ?? null,
                          exercise.createdAt,
                          exercise.updatedAt,
                        ]
                      );
                    }
                  }

                  if (Array.isArray(data.routines)) {
                    for (const routine of data.routines) {
                      await tx.runAsync(
                        `INSERT OR REPLACE INTO routines
                          (id, name, description, exercise_order, created_at, updated_at)
                         VALUES (?, ?, ?, ?, ?, ?)`,
                        [
                          routine.id,
                          routine.name,
                          routine.description ?? null,
                          JSON.stringify(routine.exerciseOrder || []),
                          routine.createdAt,
                          routine.updatedAt,
                        ]
                      );

                      if (Array.isArray(routine.exercises)) {
                        for (const exercise of routine.exercises) {
                          await tx.runAsync(
                            `INSERT OR REPLACE INTO routine_exercises
                              (id, routine_id, exercise_id, position, default_sets, default_reps, default_weight, notes)
                             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                            [
                              exercise.id,
                              routine.id,
                              exercise.exerciseId,
                              exercise.position,
                              exercise.defaultSets,
                              exercise.defaultReps ?? null,
                              exercise.defaultWeight ?? null,
                              exercise.notes ?? null,
                            ]
                          );
                        }
                      }
                    }
                  }

                  if (Array.isArray(data.workouts)) {
                    for (const workout of data.workouts) {
                      await tx.runAsync(
                        `INSERT OR REPLACE INTO workouts
                          (id, routine_id, name, started_at, completed_at, duration_seconds, notes, tags)
                         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                        [
                          workout.id,
                          workout.routineId ?? null,
                          workout.name ?? null,
                          workout.startedAt,
                          workout.completedAt ?? null,
                          workout.durationSeconds ?? null,
                          workout.notes ?? null,
                          JSON.stringify(workout.tags ?? []),
                        ]
                      );

                      for (const we of workout.exercises || []) {
                        await tx.runAsync(
                          `INSERT OR REPLACE INTO workout_exercises
                            (id, workout_id, exercise_id, position, notes)
                           VALUES (?, ?, ?, ?, ?)`,
                          [
                            we.id,
                            workout.id,
                            we.exerciseId,
                            we.position,
                            we.notes ?? null,
                          ]
                        );

                        for (const set of we.sets || []) {
                          await tx.runAsync(
                            `INSERT OR REPLACE INTO sets
                              (id, workout_exercise_id, set_number, weight, reps, rpe, is_warmup, is_pr, completed_at, notes)
                             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                            [
                              set.id,
                              we.id,
                              set.setNumber,
                              set.weight ?? null,
                              set.reps ?? null,
                              set.rpe ?? null,
                              set.isWarmup ? 1 : 0,
                              set.isPR ? 1 : 0,
                              set.completedAt ?? null,
                              set.notes ?? null,
                            ]
                          );
                        }
                      }
                    }
                  }

                  if (Array.isArray(data.personalRecords)) {
                    for (const pr of data.personalRecords) {
                      await tx.runAsync(
                        `INSERT OR REPLACE INTO personal_records
                          (id, exercise_id, pr_type, value, set_id, achieved_at)
                         VALUES (?, ?, ?, ?, ?, ?)`,
                        [
                          pr.id,
                          pr.exerciseId,
                          pr.prType,
                          pr.value,
                          pr.setId,
                          pr.achievedAt,
                        ]
                      );
                    }
                  }
                });

                Alert.alert('Import Complete', 'Your data has been restored.');
              } catch (error) {
                console.error('Import failed:', error);
                Alert.alert('Import Failed', 'Unable to import this backup.');
              } finally {
                setIsExporting(false);
              }
            },
          },
        ]
      );
    } catch (error) {
      console.error('Import failed:', error);
      Alert.alert('Import Failed', 'Failed to import data. Make sure the file is a valid ROUTN backup.');
    }
  };

  const handleClearData = () => {
    Alert.alert(
      'Clear All Data',
      'This will permanently delete all your workouts, routines, and custom exercises. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All Data',
          style: 'destructive',
          onPress: async () => {
            await db.resetDatabase();
            Alert.alert('Data Cleared', 'All workout data has been deleted.');
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Settings</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.sectionTitle}>Units</Text>
        <Card padding="none">
          <Pressable
            style={styles.settingRow}
            onPress={() => setUnits(units === 'kg' ? 'lbs' : 'kg')}
          >
            <Text style={styles.settingLabel}>Weight Unit</Text>
            <View style={styles.segmentControl}>
              <Pressable
                style={[styles.segment, units === 'kg' && styles.segmentActive]}
                onPress={() => setUnits('kg')}
              >
                <Text style={[styles.segmentText, units === 'kg' && styles.segmentTextActive]}>
                  kg
                </Text>
              </Pressable>
              <Pressable
                style={[styles.segment, units === 'lbs' && styles.segmentActive]}
                onPress={() => setUnits('lbs')}
              >
                <Text style={[styles.segmentText, units === 'lbs' && styles.segmentTextActive]}>
                  lbs
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Card>

        <Text style={styles.sectionTitle}>Rest Timer</Text>
        <Card padding="none">
          <View style={styles.settingRow}>
            <Text style={styles.settingLabel}>Enable Rest Timer</Text>
            <Switch
              value={restTimerEnabled}
              onValueChange={(value) => setRestTimer(value)}
              trackColor={{ false: colors.bg.tertiary, true: colors.accent.green }}
              thumbColor={colors.text.primary}
            />
          </View>
          
          {restTimerEnabled && (
            <>
              <View style={[styles.settingRow, styles.settingRowBorder]}>
                <Text style={styles.settingLabel}>Auto-start after set</Text>
                <Switch
                  value={autoStartRestTimer}
                  onValueChange={setAutoStartRestTimer}
                  trackColor={{ false: colors.bg.tertiary, true: colors.accent.green }}
                  thumbColor={colors.text.primary}
                />
              </View>
              
              <View style={[styles.settingRow, styles.settingRowBorder]}>
                <Text style={styles.settingLabel}>Default Duration</Text>
                <View style={styles.durationControl}>
                  <Pressable
                    style={styles.durationButton}
                    onPress={() => setRestTimer(true, Math.max(30, restTimerDuration - 15))}
                  >
                    <Ionicons name="remove" size={20} color={colors.text.primary} />
                  </Pressable>
                  <Text style={styles.durationText}>{restTimerDuration}s</Text>
                  <Pressable
                    style={styles.durationButton}
                    onPress={() => setRestTimer(true, Math.min(300, restTimerDuration + 15))}
                  >
                    <Ionicons name="add" size={20} color={colors.text.primary} />
                  </Pressable>
                </View>
              </View>
              
              <View style={[styles.settingRow, styles.settingRowBorder]}>
                <Text style={styles.settingLabel}>Vibrate when done</Text>
                <Switch
                  value={vibrateOnTimerEnd}
                  onValueChange={setVibrateOnTimerEnd}
                  trackColor={{ false: colors.bg.tertiary, true: colors.accent.green }}
                  thumbColor={colors.text.primary}
                />
              </View>
            </>
          )}
        </Card>

        <Text style={styles.sectionTitle}>Gym Mode</Text>
        <Card padding="none">
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Enable Gym Mode</Text>
              <Text style={styles.settingDescription}>
                Keeps screen on, larger buttons
              </Text>
            </View>
            <Switch
              value={gymModeEnabled}
              onValueChange={setGymMode}
              trackColor={{ false: colors.bg.tertiary, true: colors.accent.green }}
              thumbColor={colors.text.primary}
            />
          </View>
        </Card>

        <Text style={styles.sectionTitle}>Data</Text>
        <Card padding="none">
          <ListItem
            title="Export as JSON"
            subtitle="Full backup including all data"
            leftIcon="download-outline"
            onPress={handleExportJSON}
            showChevron
          />
          <ListItem
            title="Export as CSV"
            subtitle="Spreadsheet-compatible format"
            leftIcon="document-text-outline"
            onPress={handleExportCSV}
            showChevron
            style={styles.listItemBorder}
          />
          <ListItem
            title="Import Backup"
            subtitle="Restore from JSON backup"
            leftIcon="cloud-upload-outline"
            onPress={handleImport}
            showChevron
            style={styles.listItemBorder}
          />
        </Card>

        <Text style={styles.sectionTitle}>About</Text>
        <Card padding="none">
          <ListItem
            title="ROUTN"
            subtitle="Your private gym notebook"
            showChevron={false}
          />
          <View style={[styles.aboutRow, styles.listItemBorder]}>
            <Text style={styles.aboutText}>
              All your data stays on your device. No accounts, no cloud, no tracking.
            </Text>
          </View>
        </Card>

        <Button
          title="Clear All Data"
          variant="ghost"
          onPress={handleClearData}
          style={styles.dangerButton}
        />

        <Text style={styles.versionText}>Version 1.0.0</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg.primary,
  },
  header: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  title: {
    fontSize: fontSize['3xl'],
    fontWeight: '700',
    color: colors.text.primary,
  },
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
  },
  sectionTitle: {
    fontSize: fontSize.sm,
    fontWeight: '600',
    color: colors.text.secondary,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    minHeight: 52,
  },
  settingRowBorder: {
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
  },
  settingInfo: {
    flex: 1,
  },
  settingLabel: {
    fontSize: fontSize.base,
    color: colors.text.primary,
    fontWeight: '500',
  },
  settingDescription: {
    fontSize: fontSize.sm,
    color: colors.text.secondary,
    marginTop: 2,
  },
  segmentControl: {
    flexDirection: 'row',
    backgroundColor: colors.bg.tertiary,
    borderRadius: borderRadius.md,
    padding: 2,
  },
  segment: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
  },
  segmentActive: {
    backgroundColor: colors.text.primary,
  },
  segmentText: {
    fontSize: fontSize.sm,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  segmentTextActive: {
    color: colors.bg.primary,
  },
  durationControl: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  durationButton: {
    width: 32,
    height: 32,
    borderRadius: borderRadius.full,
    backgroundColor: colors.bg.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  durationText: {
    fontSize: fontSize.base,
    fontWeight: '600',
    color: colors.text.primary,
    minWidth: 48,
    textAlign: 'center',
  },
  listItemBorder: {
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
  },
  aboutRow: {
    padding: spacing.md,
  },
  aboutText: {
    fontSize: fontSize.sm,
    color: colors.text.secondary,
    lineHeight: 20,
  },
  dangerButton: {
    marginTop: spacing.xl,
  },
  versionText: {
    textAlign: 'center',
    fontSize: fontSize.sm,
    color: colors.text.muted,
    marginTop: spacing.lg,
  },
});
