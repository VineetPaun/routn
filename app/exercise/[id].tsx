import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { Card, Badge, Button } from '@/components/ui';
import { colors, fontSize, spacing, borderRadius } from '@/constants/theme';
import { useSettingsStore } from '@/store';
import * as db from '@/db';
import type { Exercise, ExerciseStats, ExerciseHistory, ProgressDataPoint } from '@/types';
import { MUSCLE_GROUP_LABELS } from '@/constants/muscles';

type ChartType = 'weight' | 'volume' | 'e1rm';

export default function ExerciseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const units = useSettingsStore((state) => state.units);

  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [stats, setStats] = useState<ExerciseStats | null>(null);
  const [history, setHistory] = useState<ExerciseHistory[]>([]);
  const [progressData, setProgressData] = useState<ProgressDataPoint[]>([]);
  const [selectedChart, setSelectedChart] = useState<ChartType>('weight');
  const [loading, setLoading] = useState(true);
  const [isFavorite, setIsFavorite] = useState(false);

  const loadData = useCallback(async () => {
    if (!id) return;

    try {
      const [exerciseData, statsData, historyData, progressDataResult] = await Promise.all([
        db.getExerciseById(id),
        db.getExerciseStats(id),
        db.getExerciseHistory(id, 20),
        db.getProgressData(id, selectedChart, 90),
      ]);

      setExercise(exerciseData);
      setStats(statsData);
      setHistory(historyData);
      setProgressData(progressDataResult);
      setIsFavorite(exerciseData?.isFavorite ?? false);
    } catch (error) {
      console.error('Failed to load exercise data:', error);
    } finally {
      setLoading(false);
    }
  }, [id, selectedChart]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleToggleFavorite = async () => {
    if (!id) return;
    try {
      const newValue = await db.toggleFavorite(id);
      setIsFavorite(newValue);
    } catch (error) {
      console.error('Failed to toggle favorite:', error);
    }
  };

  const formatWeight = (weight: number | null) => {
    if (weight === null) return '—';
    if (units === 'lbs') {
      return `${Math.round(weight * 2.205)} lbs`;
    }
    return `${weight} kg`;
  };

  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;

    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  };

  const formatRelativeDate = (timestamp: number | null) => {
    if (!timestamp) return 'Never';
    return formatDate(timestamp);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.text.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (!exercise) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Exercise not found</Text>
          <Button title="Go Back" onPress={() => router.back()} variant="secondary" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* Header */}
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color={colors.text.primary} />
        </Pressable>
        <View style={styles.headerTitle}>
          <Text style={styles.title} numberOfLines={1}>{exercise.name}</Text>
          <View style={styles.badges}>
            <Badge label={MUSCLE_GROUP_LABELS[exercise.muscleGroup]} variant="default" />
            {exercise.isCustom && <Badge label="Custom" variant="warning" />}
          </View>
        </View>
        <Pressable style={styles.favoriteButton} onPress={handleToggleFavorite}>
          <Ionicons
            name={isFavorite ? 'heart' : 'heart-outline'}
            size={24}
            color={isFavorite ? colors.accent.red : colors.text.secondary}
          />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Stats Overview */}
        {stats && stats.workoutCount > 0 && (
          <Animated.View entering={FadeIn.delay(100)}>
            <Text style={styles.sectionTitle}>Personal Records</Text>
            <View style={styles.statsGrid}>
              <Card style={styles.statCard}>
                <Text style={styles.statLabel}>Max Weight</Text>
                <Text style={styles.statValue}>{formatWeight(stats.maxWeight)}</Text>
              </Card>
              <Card style={styles.statCard}>
                <Text style={styles.statLabel}>Max Reps</Text>
                <Text style={styles.statValue}>{stats.maxReps ?? '—'}</Text>
              </Card>
              <Card style={styles.statCard}>
                <Text style={styles.statLabel}>Est. 1RM</Text>
                <Text style={styles.statValue}>{formatWeight(stats.estimated1RM)}</Text>
              </Card>
              <Card style={styles.statCard}>
                <Text style={styles.statLabel}>Total Volume</Text>
                <Text style={styles.statValue}>
                  {stats.totalVolume > 1000
                    ? `${(stats.totalVolume / 1000).toFixed(1)}k`
                    : stats.totalVolume}
                </Text>
              </Card>
            </View>

            <View style={styles.infoRow}>
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>Total Workouts</Text>
                <Text style={styles.infoValue}>{stats.workoutCount}</Text>
              </View>
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>Total Sets</Text>
                <Text style={styles.infoValue}>{stats.totalSets}</Text>
              </View>
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>Last Performed</Text>
                <Text style={styles.infoValue}>{formatRelativeDate(stats.lastPerformedAt)}</Text>
              </View>
            </View>
          </Animated.View>
        )}

        {/* Progress Chart Placeholder */}
        {progressData.length > 1 && (
          <Animated.View entering={FadeInDown.delay(200)}>
            <Text style={styles.sectionTitle}>Progress</Text>
            <View style={styles.chartTabs}>
              {(['weight', 'volume', 'e1rm'] as ChartType[]).map((type) => (
                <Pressable
                  key={type}
                  style={[styles.chartTab, selectedChart === type && styles.chartTabActive]}
                  onPress={() => setSelectedChart(type)}
                >
                  <Text style={[styles.chartTabText, selectedChart === type && styles.chartTabTextActive]}>
                    {type === 'weight' ? 'Weight' : type === 'volume' ? 'Volume' : 'Est 1RM'}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Card style={styles.chartContainer}>
              <View style={styles.chartPlaceholder}>
                <Ionicons name="trending-up" size={32} color={colors.text.muted} />
                <Text style={styles.chartPlaceholderText}>
                  {progressData.length} data points
                </Text>
                <Text style={styles.chartPlaceholderSubtext}>
                  Chart visualization coming soon
                </Text>
              </View>
            </Card>
          </Animated.View>
        )}

        {/* History */}
        <Animated.View entering={FadeInDown.delay(300)}>
          <Text style={styles.sectionTitle}>History</Text>
          {history.length === 0 ? (
            <Card style={styles.emptyHistory}>
              <Ionicons name="fitness-outline" size={32} color={colors.text.muted} />
              <Text style={styles.emptyHistoryText}>No workout history yet</Text>
              <Text style={styles.emptyHistorySubtext}>
                Start a workout to track your progress
              </Text>
            </Card>
          ) : (
            history.map((entry, index) => (
              <Animated.View
                key={entry.workoutId}
                entering={FadeInDown.delay(350 + index * 50)}
              >
                <Card style={styles.historyCard}>
                  <View style={styles.historyHeader}>
                    <Text style={styles.historyDate}>{formatDate(entry.date)}</Text>
                    {entry.bestSet && (
                      <Text style={styles.historyBest}>
                        Best: {formatWeight(entry.bestSet.weight)} × {entry.bestSet.reps}
                      </Text>
                    )}
                  </View>
                  <View style={styles.historySets}>
                    {entry.sets.map((set, setIndex) => (
                      <View key={setIndex} style={styles.historySet}>
                        <Text style={styles.historySetNumber}>{set.setNumber}</Text>
                        <Text style={styles.historySetData}>
                          {formatWeight(set.weight)} × {set.reps ?? 0}
                          {set.rpe && <Text style={styles.historySetRpe}> @{set.rpe}</Text>}
                        </Text>
                        {set.isPR && <Badge label="PR" variant="success" size="sm" />}
                      </View>
                    ))}
                  </View>
                </Card>
              </Animated.View>
            ))
          )}
        </Animated.View>

        {/* Exercise Info */}
        <Animated.View entering={FadeInDown.delay(400)}>
          <Text style={styles.sectionTitle}>Details</Text>
          <Card>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Muscle Group</Text>
              <Text style={styles.detailValue}>{MUSCLE_GROUP_LABELS[exercise.muscleGroup]}</Text>
            </View>
            {exercise.secondaryMuscles.length > 0 && (
              <View style={[styles.detailRow, styles.detailRowBorder]}>
                <Text style={styles.detailLabel}>Secondary</Text>
                <Text style={styles.detailValue}>
                  {exercise.secondaryMuscles.map((m) => MUSCLE_GROUP_LABELS[m]).join(', ')}
                </Text>
              </View>
            )}
            <View style={[styles.detailRow, styles.detailRowBorder]}>
              <Text style={styles.detailLabel}>Category</Text>
              <Text style={styles.detailValue}>
                {exercise.category.charAt(0).toUpperCase() + exercise.category.slice(1)}
              </Text>
            </View>
            {exercise.equipment && (
              <View style={[styles.detailRow, styles.detailRowBorder]}>
                <Text style={styles.detailLabel}>Equipment</Text>
                <Text style={styles.detailValue}>
                  {exercise.equipment.replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase())}
                </Text>
              </View>
            )}
            {exercise.notes && (
              <View style={[styles.detailRow, styles.detailRowBorder]}>
                <Text style={styles.detailLabel}>Notes</Text>
                <Text style={styles.detailValue}>{exercise.notes}</Text>
              </View>
            )}
          </Card>
        </Animated.View>

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg.primary,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.md,
  },
  errorText: {
    fontSize: fontSize.lg,
    color: colors.text.secondary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    flex: 1,
    marginLeft: spacing.xs,
  },
  title: {
    fontSize: fontSize.xl,
    fontWeight: '700',
    color: colors.text.primary,
  },
  badges: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginTop: 4,
  },
  favoriteButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    padding: spacing.md,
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
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  statCard: {
    width: '48%',
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  statLabel: {
    fontSize: fontSize.sm,
    color: colors.text.secondary,
    marginBottom: 4,
  },
  statValue: {
    fontSize: fontSize['2xl'],
    fontWeight: '700',
    color: colors.text.primary,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    paddingHorizontal: spacing.sm,
  },
  infoItem: {
    alignItems: 'center',
  },
  infoLabel: {
    fontSize: fontSize.xs,
    color: colors.text.muted,
    marginBottom: 2,
  },
  infoValue: {
    fontSize: fontSize.sm,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  chartTabs: {
    flexDirection: 'row',
    backgroundColor: colors.bg.tertiary,
    borderRadius: borderRadius.md,
    padding: 2,
    marginBottom: spacing.sm,
  },
  chartTab: {
    flex: 1,
    paddingVertical: spacing.xs,
    alignItems: 'center',
    borderRadius: borderRadius.sm,
  },
  chartTabActive: {
    backgroundColor: colors.bg.elevated,
  },
  chartTabText: {
    fontSize: fontSize.sm,
    fontWeight: '500',
    color: colors.text.secondary,
  },
  chartTabTextActive: {
    color: colors.text.primary,
  },
  chartContainer: {
    padding: spacing.lg,
  },
  chartPlaceholder: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  chartPlaceholderText: {
    fontSize: fontSize.base,
    color: colors.text.secondary,
    marginTop: spacing.sm,
  },
  chartPlaceholderSubtext: {
    fontSize: fontSize.sm,
    color: colors.text.muted,
    marginTop: 4,
  },
  emptyHistory: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  emptyHistoryText: {
    fontSize: fontSize.base,
    color: colors.text.secondary,
    marginTop: spacing.sm,
  },
  emptyHistorySubtext: {
    fontSize: fontSize.sm,
    color: colors.text.muted,
    marginTop: 4,
  },
  historyCard: {
    marginBottom: spacing.sm,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  historyDate: {
    fontSize: fontSize.base,
    fontWeight: '600',
    color: colors.text.primary,
  },
  historyBest: {
    fontSize: fontSize.sm,
    color: colors.accent.green,
  },
  historySets: {
    gap: spacing.xs,
  },
  historySet: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  historySetNumber: {
    width: 20,
    fontSize: fontSize.sm,
    fontWeight: '600',
    color: colors.text.muted,
  },
  historySetData: {
    flex: 1,
    fontSize: fontSize.base,
    color: colors.text.primary,
  },
  historySetRpe: {
    color: colors.text.secondary,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
  },
  detailRowBorder: {
    borderTopWidth: 1,
    borderTopColor: colors.border.subtle,
  },
  detailLabel: {
    fontSize: fontSize.base,
    color: colors.text.secondary,
  },
  detailValue: {
    fontSize: fontSize.base,
    color: colors.text.primary,
    fontWeight: '500',
    maxWidth: '60%',
    textAlign: 'right',
  },
  bottomSpacer: {
    height: spacing.xl,
  },
});
