import React, { useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSequence,
  withDelay,
  runOnJS,
  Easing,
  useReducedMotion,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { colors, fontSize, spacing, borderRadius } from '@/constants/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface PRAnimationProps {
  visible: boolean;
  prType: 'max_weight' | 'max_reps' | 'max_volume' | 'estimated_1rm';
  value?: string;
  onComplete?: () => void;
}

const PR_LABELS: Record<string, string> = {
  max_weight: 'New Weight PR!',
  max_reps: 'New Rep PR!',
  max_volume: 'New Volume PR!',
  estimated_1rm: 'New 1RM Estimate!',
};

export function PRAnimation({ visible, prType, value, onComplete }: PRAnimationProps) {
  const scale = useSharedValue(0);
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(20);
  const iconRotate = useSharedValue(0);
  const starScale = useSharedValue(0);
  const reduceMotion = useReducedMotion();

  const triggerHaptic = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, []);

  const handleComplete = useCallback(() => {
    if (onComplete) {
      onComplete();
    }
  }, [onComplete]);

  useEffect(() => {
    if (visible) {
      // Trigger haptic feedback
      triggerHaptic();

      if (reduceMotion) {
        scale.value = 1;
        opacity.value = 1;
        translateY.value = 0;
        iconRotate.value = 0;
        starScale.value = 1;
      } else {
        // Animate in
        scale.value = withSequence(
          withTiming(1.05, { duration: 160 }),
          withTiming(1, { duration: 160 })
        );
        
        opacity.value = withTiming(1, { duration: 160 });
        
        translateY.value = withTiming(0, { duration: 160, easing: Easing.out(Easing.ease) });
        
        iconRotate.value = withSequence(
          withDelay(80, withTiming(-8, { duration: 120 })),
          withTiming(8, { duration: 120 }),
          withTiming(0, { duration: 120 })
        );

        starScale.value = withDelay(
          160,
          withSequence(
            withTiming(1.1, { duration: 120 }),
            withTiming(1, { duration: 120 })
          )
        );
      }

      // Auto dismiss after delay
      const timeout = setTimeout(() => {
        if (reduceMotion) {
          opacity.value = 0;
          translateY.value = -10;
          runOnJS(handleComplete)();
        } else {
          opacity.value = withTiming(0, { duration: 180 });
          translateY.value = withTiming(-10, { duration: 180, easing: Easing.in(Easing.ease) }, () => {
            runOnJS(handleComplete)();
          });
        }
      }, 2000);

      return () => clearTimeout(timeout);
    } else {
      scale.value = 0;
      opacity.value = 0;
      translateY.value = 20;
      iconRotate.value = 0;
      starScale.value = 0;
    }
  }, [
    visible,
    reduceMotion,
    scale,
    opacity,
    translateY,
    iconRotate,
    starScale,
    triggerHaptic,
    handleComplete,
  ]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${iconRotate.value}deg` }],
  }));

  const starStyle = useAnimatedStyle(() => ({
    transform: [{ scale: starScale.value }],
  }));

  if (!visible) return null;

  return (
    <View style={styles.overlay} pointerEvents="none">
      <Animated.View style={[styles.container, containerStyle]}>
        <Animated.View style={[styles.iconContainer, iconStyle]}>
          <Ionicons name="trophy" size={28} color={colors.accent.amber} />
        </Animated.View>
        
        <View style={styles.textContainer}>
          <Text style={styles.title}>{PR_LABELS[prType] || 'Personal Record!'}</Text>
          {value && <Text style={styles.value}>{value}</Text>}
        </View>

        <Animated.View style={[styles.star, styles.starTopLeft, starStyle]}>
          <Ionicons name="star" size={12} color={colors.accent.amber} />
        </Animated.View>
        <Animated.View style={[styles.star, styles.starTopRight, starStyle]}>
          <Ionicons name="star" size={10} color={colors.accent.amber} />
        </Animated.View>
        <Animated.View style={[styles.star, styles.starBottomRight, starStyle]}>
          <Ionicons name="star" size={8} color={colors.accent.amber} />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg.elevated,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderWidth: 2,
    borderColor: colors.accent.amber,
    shadowColor: colors.accent.amber,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    maxWidth: SCREEN_WIDTH - spacing.xl * 2,
  },
  iconContainer: {
    marginRight: spacing.md,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontSize: fontSize.lg,
    fontWeight: '700',
    color: colors.text.primary,
  },
  value: {
    fontSize: fontSize.sm,
    color: colors.accent.amber,
    fontWeight: '600',
    marginTop: 2,
  },
  star: {
    position: 'absolute',
  },
  starTopLeft: {
    top: -6,
    left: -4,
  },
  starTopRight: {
    top: -4,
    right: 20,
  },
  starBottomRight: {
    bottom: -2,
    right: -2,
  },
});
