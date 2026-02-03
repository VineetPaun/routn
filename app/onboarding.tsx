import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { FadeInDown, FadeInUp, useReducedMotion } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui';
import { colors, fontSize, spacing } from '@/constants/theme';
import { useSettingsStore } from '@/store';

const FEATURES = [
  {
    icon: 'fitness-outline' as const,
    title: 'Track Every Rep',
    description: 'Log sets, weight, and reps with automatic PR detection',
  },
  {
    icon: 'phone-portrait-outline' as const,
    title: 'Works Offline',
    description: 'All data stays on your device. No account needed.',
  },
  {
    icon: 'timer-outline' as const,
    title: 'Built-in Rest Timer',
    description: 'Auto-starts between sets to keep you on track',
  },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const completeOnboarding = useSettingsStore((state) => state.completeOnboarding);
  const reduceMotion = useReducedMotion();

  const handleGetStarted = () => {
    completeOnboarding();
    router.replace('/(tabs)/workout');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.content}>
        <Animated.View entering={reduceMotion ? undefined : FadeInUp.delay(100).springify()}>
          <View style={styles.logoContainer}>
            <View style={styles.logoIcon}>
              <Ionicons name="barbell" size={40} color={colors.text.primary} />
            </View>
            <Text style={styles.logoText}>ROUTN</Text>
          </View>
        </Animated.View>

        <Animated.View 
          style={styles.heroSection}
          entering={reduceMotion ? undefined : FadeInUp.delay(200).springify()}
        >
          <Text style={styles.heroTitle}>Your Private{'\n'}Gym Notebook</Text>
          <Text style={styles.heroSubtitle}>
            Simple, distraction-free workout logging that respects your privacy.
          </Text>
        </Animated.View>

        <View style={styles.featuresSection}>
          {FEATURES.map((feature, index) => (
            <Animated.View
              key={feature.title}
              style={styles.featureRow}
              entering={reduceMotion ? undefined : FadeInDown.delay(300 + index * 100).springify()}
            >
              <View style={styles.featureIcon}>
                <Ionicons name={feature.icon} size={24} color={colors.accent.green} />
              </View>
              <View style={styles.featureText}>
                <Text style={styles.featureTitle}>{feature.title}</Text>
                <Text style={styles.featureDescription}>{feature.description}</Text>
              </View>
            </Animated.View>
          ))}
        </View>
      </View>

      <Animated.View 
        style={styles.footer}
        entering={reduceMotion ? undefined : FadeInDown.delay(700).springify()}
      >
        <Button
          title="Get Started"
          onPress={handleGetStarted}
          size="lg"
          fullWidth
        />
        <Text style={styles.privacyText}>
          No sign up required • No data collection
        </Text>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg.primary,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  logoIcon: {
    width: 56,
    height: 56,
    borderRadius: 14,
    backgroundColor: colors.bg.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    fontSize: fontSize['3xl'],
    fontWeight: '700',
    color: colors.text.primary,
    letterSpacing: 2,
  },
  heroSection: {
    marginTop: spacing['2xl'],
    alignItems: 'center',
  },
  heroTitle: {
    fontSize: fontSize['4xl'],
    fontWeight: '700',
    color: colors.text.primary,
    textAlign: 'center',
    lineHeight: 44,
  },
  heroSubtitle: {
    fontSize: fontSize.lg,
    color: colors.text.secondary,
    textAlign: 'center',
    marginTop: spacing.md,
    lineHeight: 26,
  },
  featuresSection: {
    marginTop: spacing['2xl'],
    gap: spacing.lg,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  featureIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.bg.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureText: {
    flex: 1,
  },
  featureTitle: {
    fontSize: fontSize.base,
    fontWeight: '600',
    color: colors.text.primary,
  },
  featureDescription: {
    fontSize: fontSize.sm,
    color: colors.text.secondary,
    marginTop: 2,
    lineHeight: 20,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  privacyText: {
    fontSize: fontSize.sm,
    color: colors.text.muted,
    textAlign: 'center',
    marginTop: spacing.md,
  },
});
