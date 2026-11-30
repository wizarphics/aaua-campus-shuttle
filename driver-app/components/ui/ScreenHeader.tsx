import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  action?: ReactNode;
}

/** Shared top-of-screen treatment: respects the status bar and keeps every
 * driver screen on the same typographic rhythm. */
export function ScreenHeader({ title, subtitle, eyebrow, action }: ScreenHeaderProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={{ paddingTop: insets.top + 18 }} className="px-6 pb-5">
      {eyebrow ? (
        <Text className="mb-1.5 text-[11px] font-semibold uppercase tracking-widest text-primaryLight">
          {eyebrow}
        </Text>
      ) : null}
      <View className="flex-row items-end justify-between gap-3">
        <View className="flex-1">
          <Text className="text-[28px] font-semibold leading-8 text-textPrimary">{title}</Text>
          {subtitle ? <Text className="mt-1.5 text-sm text-textSecondary">{subtitle}</Text> : null}
        </View>
        {action}
      </View>
    </View>
  );
}
