import React, { useState, useRef } from 'react';
import { View, Text, TextInput, StyleSheet, Pressable } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withSequence,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { SwipeableRow } from '@/components/ui';
import { colors, fontSize, spacing, borderRadius, animation } from '@/constants/theme';
import type { SetData } from '@/types';
import { useIsGymModeActive } from '@/store';

interface SetRowProps {
  set: SetData;
  setNumber: number;
  previousSet?: { weight: number; reps: number } | null;
  onUpdate: (data: Partial<SetData>) => void;
  onDelete: () => void;
  onComplete: (weight: number, reps: number) => void;
  showPRBadge?: boolean;
  isGymMode?: boolean;
}

export function SetRow({
  set,
  setNumber,
  previousSet,
  onUpdate,
  onDelete,
  onComplete,
  showPRBadge = false,
}: SetRowProps) {
  const isGymMode = useIsGymModeActive();
  const [weight, setWeight] = useState(set.weight?.toString() ?? '');
  const [reps, setReps] = useState(set.reps?.toString() ?? '');
  const scale = useSharedValue(1);
  const prScale = useSharedValue(showPRBadge ? 1 : 0);
  const weightRef = useRef<TextInput>(null);
  const repsRef = useRef<TextInput>(null);

  const isCompleted = set.completedAt !== null;

  React.useEffect(() => {
    if (showPRBadge) {
      prScale.value = withSequence(
        withTiming(1.2, { duration: animation.fast }),
        withTiming(1, { duration: animation.normal })
      );
    }
  }, [showPRBadge]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const prBadgeStyle = useAnimatedStyle(() => ({
    transform: [{ scale: prScale.value }],
    opacity: prScale.value,
  }));

  const handleComplete = () => {
    const w = parseFloat(weight) || 0;
    const r = parseInt(reps, 10) || 0;
    
    if (w > 0 && r > 0) {
      scale.value = withSequence(
        withTiming(0.95, { duration: animation.fast }),
        withTiming(1, { duration: animation.fast })
      );
      onComplete(w, r);
    }
  };

  const handleWeightChange = (text: string) => {
    setWeight(text);
    const parsed = parseFloat(text);
    if (!isNaN(parsed)) {
      onUpdate({ weight: parsed });
    }
  };

  const handleRepsChange = (text: string) => {
    setReps(text);
    const parsed = parseInt(text, 10);
    if (!isNaN(parsed)) {
      onUpdate({ reps: parsed });
    }
  };

  const toggleWarmup = () => {
    onUpdate({ isWarmup: !set.isWarmup });
  };

  return (
    <SwipeableRow onDelete={onDelete}>
      <Animated.View
        style={[
          styles.container,
          isCompleted && styles.completed,
          set.isWarmup && styles.warmup,
          isGymMode && styles.gymMode,
          animatedStyle,
        ]}
      >
        <View style={styles.setInfo}>
          <Pressable onPress={toggleWarmup} style={styles.setNumber}>
            <Text
              style={[
                styles.setNumberText,
                set.isWarmup && styles.warmupText,
                isGymMode && styles.gymModeText,
              ]}
            >
              {set.isWarmup ? 'W' : setNumber}
            </Text>
          </Pressable>
          
          {previousSet && !isCompleted && (
            <Text style={styles.previousText}>
              {previousSet.weight}×{previousSet.reps}
            </Text>
          )}
        </View>

        <View style={styles.inputs}>
          <View style={styles.inputGroup}>
            <TextInput
              ref={weightRef}
              style={[
                styles.input,
                isCompleted && styles.inputCompleted,
                isGymMode && styles.gymModeInput,
              ]}
              value={weight}
              onChangeText={handleWeightChange}
              placeholder="—"
              placeholderTextColor={colors.text.muted}
              keyboardType="decimal-pad"
              returnKeyType="next"
              onSubmitEditing={() => repsRef.current?.focus()}
              editable={!isCompleted}
            />
            <Text style={[styles.unit, isGymMode && styles.gymModeUnit]}>kg</Text>
          </View>

          <Text style={styles.separator}>×</Text>

          <View style={styles.inputGroup}>
            <TextInput
              ref={repsRef}
              style={[
                styles.input,
                isCompleted && styles.inputCompleted,
                isGymMode && styles.gymModeInput,
              ]}
              value={reps}
              onChangeText={handleRepsChange}
              placeholder="—"
              placeholderTextColor={colors.text.muted}
              keyboardType="number-pad"
              returnKeyType="done"
              onSubmitEditing={handleComplete}
              editable={!isCompleted}
            />
            <Text style={[styles.unit, isGymMode && styles.gymModeUnit]}>reps</Text>
          </View>
        </View>

        <View style={styles.actions}>
          {(showPRBadge || set.isPR) && (
            <Animated.View style={[styles.prBadge, prBadgeStyle]}>
              <Text style={styles.prText}>PR</Text>
            </Animated.View>
          )}
          
          <Pressable
            onPress={handleComplete}
            style={[
              styles.checkButton,
              isCompleted && styles.checkButtonCompleted,
              isGymMode && styles.gymModeCheckButton,
            ]}
          >
            <Ionicons
              name={isCompleted ? 'checkmark' : 'checkmark'}
              size={isGymMode ? 24 : 20}
              color={isCompleted ? colors.accent.green : colors.text.muted}
            />
          </Pressable>
        </View>
      </Animated.View>
    </SwipeableRow>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.bg.secondary,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  completed: {
    backgroundColor: `${colors.accent.green}08`,
  },
  warmup: {
    backgroundColor: colors.bg.tertiary,
    opacity: 0.8,
  },
  gymMode: {
    paddingVertical: spacing.md,
  },
  setInfo: {
    width: 60,
    alignItems: 'flex-start',
  },
  setNumber: {
    width: 28,
    height: 28,
    borderRadius: borderRadius.full,
    backgroundColor: colors.bg.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  setNumberText: {
    fontSize: fontSize.sm,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  warmupText: {
    color: colors.text.muted,
    fontSize: fontSize.xs,
  },
  gymModeText: {
    fontSize: fontSize.base,
  },
  previousText: {
    fontSize: fontSize.xs,
    color: colors.text.muted,
    marginTop: 2,
  },
  inputs: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  inputGroup: {
    alignItems: 'center',
  },
  input: {
    width: 70,
    height: 40,
    backgroundColor: colors.bg.tertiary,
    borderRadius: borderRadius.sm,
    textAlign: 'center',
    fontSize: fontSize.lg,
    fontWeight: '600',
    color: colors.text.primary,
  },
  inputCompleted: {
    backgroundColor: 'transparent',
    color: colors.text.secondary,
  },
  gymModeInput: {
    width: 90,
    height: 52,
    fontSize: fontSize.xl,
  },
  unit: {
    fontSize: fontSize.xs,
    color: colors.text.muted,
    marginTop: 2,
  },
  gymModeUnit: {
    fontSize: fontSize.sm,
  },
  separator: {
    fontSize: fontSize.lg,
    color: colors.text.muted,
    marginHorizontal: spacing.xs,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    width: 80,
    justifyContent: 'flex-end',
  },
  prBadge: {
    backgroundColor: `${colors.accent.green}20`,
    borderWidth: 1,
    borderColor: colors.accent.green,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  prText: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    color: colors.accent.green,
  },
  checkButton: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.full,
    backgroundColor: colors.bg.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkButtonCompleted: {
    backgroundColor: `${colors.accent.green}20`,
  },
  gymModeCheckButton: {
    width: 48,
    height: 48,
  },
});
