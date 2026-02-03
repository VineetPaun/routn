import React from 'react';
import { Pressable, Text } from 'react-native';

interface TagChipProps {
  label: string;
  active?: boolean;
  onPress?: () => void;
}

export function TagChip({ label, active = false, onPress }: TagChipProps) {
  return (
    <Pressable
      onPress={onPress}
      className={`px-3 py-1 rounded-full ${active ? 'bg-text-primary' : 'bg-bg-tertiary'}`}
    >
      <Text
        className={`text-sm font-medium ${active ? 'text-bg-primary' : 'text-text-secondary'}`}
      >
        {label}
      </Text>
    </Pressable>
  );
}
