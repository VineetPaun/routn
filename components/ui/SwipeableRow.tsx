import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  runOnJS,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { colors, animation } from '@/constants/theme';

const SCREEN_WIDTH = Dimensions.get('window').width;
const SWIPE_THRESHOLD = 80;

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
  const rowHeight = useSharedValue<number | null>(null);

  const triggerHaptic = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const handleDelete = () => {
    if (onDelete) {
      onDelete();
    }
  };

  const panGesture = Gesture.Pan()
    .enabled(enabled)
    .activeOffsetX([-10, 10])
    .failOffsetY([-5, 5])
    .onUpdate((event) => {
      const clampedTranslation = Math.max(
        -SCREEN_WIDTH * 0.4,
        Math.min(0, event.translationX)
      );
      translateX.value = clampedTranslation;
    })
    .onEnd((event) => {
      if (event.translationX < -SWIPE_THRESHOLD && onDelete) {
        runOnJS(triggerHaptic)();
        translateX.value = withTiming(-SCREEN_WIDTH, { duration: animation.normal }, () => {
          runOnJS(handleDelete)();
        });
      } else {
        translateX.value = withTiming(0, { duration: animation.normal });
      }
    });

  const rowStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const deleteButtonStyle = useAnimatedStyle(() => {
    const opacity = interpolate(
      translateX.value,
      [-SWIPE_THRESHOLD, 0],
      [1, 0],
      Extrapolation.CLAMP
    );

    const scale = interpolate(
      translateX.value,
      [-SWIPE_THRESHOLD, -SWIPE_THRESHOLD / 2, 0],
      [1, 0.8, 0.5],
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
      <Animated.View style={[styles.deleteButton, deleteButtonStyle]}>
        <View style={styles.deleteInner}>
          <Animated.Text style={styles.deleteText}>Delete</Animated.Text>
        </View>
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
  deleteButton: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: SWIPE_THRESHOLD + 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteInner: {
    backgroundColor: colors.accent.red,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  deleteText: {
    color: colors.text.primary,
    fontWeight: '600',
    fontSize: 14,
  },
});
