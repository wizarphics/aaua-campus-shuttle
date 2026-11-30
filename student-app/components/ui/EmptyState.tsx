import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

export function EmptyState({
  icon,
  title,
  message,
}: {
  icon?: ReactNode;
  title: string;
  message?: string;
}) {
  return (
    <View className="items-center rounded-2xl border border-dashed border-borderStrong bg-surfaceCard/60 px-6 py-10">
      {icon ? <View className="mb-3">{icon}</View> : null}
      <Text className="text-center text-base font-semibold text-textPrimary">{title}</Text>
      {message ? (
        <Text className="mt-2 text-center text-sm leading-5 text-textSecondary">{message}</Text>
      ) : null}
    </View>
  );
}
