import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { colors, borderRadius, fontSize, spacing } from '@/constants/theme';

interface BadgeProps {
  label: string;
  variant?: 'default' | 'success' | 'warning' | 'error' | 'pr';
  size?: 'sm' | 'md';
  style?: ViewStyle;
}

export function Badge({
  label,
  variant = 'default',
  size = 'sm',
  style,
}: BadgeProps) {
  return (
    <View style={[styles.base, styles[variant], styles[`size_${size}`], style]}>
      <Text style={[styles.text, styles[`text_${variant}`], styles[`text_${size}`]]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: borderRadius.full,
    alignSelf: 'flex-start',
  },
  default: {
    backgroundColor: colors.bg.tertiary,
  },
  success: {
    backgroundColor: `${colors.accent.green}20`,
  },
  warning: {
    backgroundColor: `${colors.accent.amber}20`,
  },
  error: {
    backgroundColor: `${colors.accent.red}20`,
  },
  pr: {
    backgroundColor: `${colors.accent.green}20`,
    borderWidth: 1,
    borderColor: colors.accent.green,
  },
  size_sm: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  size_md: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  text: {
    fontWeight: '600',
  },
  text_default: {
    color: colors.text.secondary,
  },
  text_success: {
    color: colors.accent.green,
  },
  text_warning: {
    color: colors.accent.amber,
  },
  text_error: {
    color: colors.accent.red,
  },
  text_pr: {
    color: colors.accent.green,
  },
  text_sm: {
    fontSize: fontSize.xs,
  },
  text_md: {
    fontSize: fontSize.sm,
  },
});
