import React from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  runOnJS,
  interpolate,
  Extrapolation,
  useReducedMotion,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { colors, animation } from '@/constants/theme';

const SWIPE_THRESHOLD = 50;

interface SwipeableRowProps {
  children: React.ReactNode;
  onDelete?: () => void;
  onEdit?: () => void;
  enabled?: boolean;
}

export function SwipeableRow({
  children,
  onDelete,
  onEdit,
  enabled = true,
}: SwipeableRowProps) {
  const translateX = useSharedValue(0);
  const reduceMotion = useReducedMotion();
  const actionCount = (onEdit ? 1 : 0) + (onDelete ? 1 : 0);
  const actionWidth = actionCount * 84;

  const triggerHaptic = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const closeRow = () => {
    translateX.value = reduceMotion ? 0 : withTiming(0, { duration: animation.normal });
  };

  const handleEdit = () => {
    if (onEdit) {
      onEdit();
      closeRow();
    }
  };

  const handleDelete = () => {
    if (onDelete) {
      onDelete();
      closeRow();
    }
  };

  const panGesture = Gesture.Pan()
    .enabled(enabled)
    .activeOffsetX([-10, 10])
    .failOffsetY([-5, 5])
    .onUpdate((event) => {
      const clampedTranslation = Math.max(-actionWidth, Math.min(0, event.translationX));
      translateX.value = clampedTranslation;
    })
    .onEnd(() => {
      if (actionCount === 0) {
        translateX.value = withTiming(0, { duration: animation.normal });
        return;
      }
      if (translateX.value < -SWIPE_THRESHOLD) {
        runOnJS(triggerHaptic)();
        translateX.value = reduceMotion
          ? -actionWidth
          : withTiming(-actionWidth, { duration: animation.normal });
      } else {
        translateX.value = reduceMotion
          ? 0
          : withTiming(0, { duration: animation.normal });
      }
    });

  const rowStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const actionsStyle = useAnimatedStyle(() => {
    const opacity = interpolate(
      translateX.value,
      [-SWIPE_THRESHOLD, 0],
      [1, 0],
      Extrapolation.CLAMP
    );

    const scale = interpolate(
      translateX.value,
      [-SWIPE_THRESHOLD, -SWIPE_THRESHOLD / 2, 0],
      [1, 0.9, 0.8],
      Extrapolation.CLAMP
    );

    return {
      opacity,
      transform: [{ scale }],
    };
  });

  if (!enabled) {
    return <>{children}</>;
  }

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.actions, actionsStyle]}>
        {onEdit && (
          <Pressable style={[styles.actionButton, styles.editButton]} onPress={handleEdit}>
            <Animated.Text style={styles.actionText}>Edit</Animated.Text>
          </Pressable>
        )}
        {onDelete && (
          <Pressable style={[styles.actionButton, styles.deleteButton]} onPress={handleDelete}>
            <Animated.Text style={styles.actionText}>Delete</Animated.Text>
          </Pressable>
        )}
      </Animated.View>
      <GestureDetector gesture={panGesture}>
        <Animated.View style={[styles.row, rowStyle]}>
          {children}
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    overflow: 'hidden',
  },
  row: {
    backgroundColor: colors.bg.secondary,
  },
  actions: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 8,
  },
  actionButton: {
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  editButton: {
    backgroundColor: colors.bg.tertiary,
    borderWidth: 1,
    borderColor: colors.border.default,
  },
  deleteButton: {
    backgroundColor: colors.accent.red,
  },
  actionText: {
    color: colors.text.primary,
    fontWeight: '600',
    fontSize: 14,
  },
});
