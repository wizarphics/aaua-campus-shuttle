import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

export function SectionHeader({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <View className="mb-3 flex-row items-center justify-between">
      <Text className="text-base font-semibold text-textPrimary">{title}</Text>
      {action}
    </View>
  );
}
