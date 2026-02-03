import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
  useReducedMotion,
} from 'react-native-reanimated';
import { colors, fontSize, spacing, borderRadius, animation } from '@/constants/theme';

interface AchievementToastProps {
  visible: boolean;
  title: string | null;
  subtitle?: string | null;
}

export function AchievementToast({ visible, title, subtitle }: AchievementToastProps) {
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.98);
  const translateY = useSharedValue(6);

  useEffect(() => {
    if (visible) {
      if (reduceMotion) {
        opacity.value = 1;
        scale.value = 1;
        translateY.value = 0;
        return;
      }
      opacity.value = withTiming(1, { duration: animation.normal, easing: Easing.out(Easing.ease) });
      scale.value = withTiming(1, { duration: animation.normal, easing: Easing.out(Easing.ease) });
      translateY.value = withTiming(0, { duration: animation.normal, easing: Easing.out(Easing.ease) });
    } else {
      if (reduceMotion) {
        opacity.value = 0;
        scale.value = 0.98;
        translateY.value = 6;
        return;
      }
      opacity.value = withTiming(0, { duration: animation.fast, easing: Easing.in(Easing.ease) });
      scale.value = withTiming(0.98, { duration: animation.fast, easing: Easing.in(Easing.ease) });
      translateY.value = withTiming(6, { duration: animation.fast, easing: Easing.in(Easing.ease) });
    }
  }, [visible, reduceMotion, opacity, scale, translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }, { scale: scale.value }],
  }));

  if (!visible || !title) return null;

  return (
    <View pointerEvents="none" style={styles.overlay}>
      <Animated.View style={[styles.toast, animatedStyle]}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: spacing.xl,
    left: spacing.md,
    right: spacing.md,
    alignItems: 'center',
    zIndex: 1000,
  },
  toast: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: colors.bg.elevated,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  title: {
    fontSize: fontSize.base,
    fontWeight: '700',
    color: colors.text.primary,
  },
  subtitle: {
    fontSize: fontSize.sm,
    color: colors.text.secondary,
    marginTop: 4,
  },
});
