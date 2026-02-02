import { Redirect } from 'expo-router';
import { useHasSeenOnboarding } from '@/store';

export default function Index() {
  const hasSeenOnboarding = useHasSeenOnboarding();

  if (!hasSeenOnboarding) {
    return <Redirect href={'/onboarding' as any} />;
  }

  return <Redirect href={'/(tabs)/workout' as any} />;
}
