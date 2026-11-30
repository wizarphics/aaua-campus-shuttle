import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { shadow } from '../../constants/theme';
import { BrandMark } from './BrandMark';

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const insets = useSafeAreaInsets();

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-surface"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + 28,
          paddingBottom: insets.bottom + 32,
        }}
      >
        <View className="px-6">
          <View className="mb-8">
            <BrandMark />
          </View>

          <View className="rounded-3xl border border-border bg-surfaceCard p-6" style={shadow.card}>
            <Text className="text-xl font-semibold text-textPrimary">{title}</Text>
            {subtitle ? (
              <Text className="mt-1.5 text-sm leading-5 text-textSecondary">{subtitle}</Text>
            ) : null}
            <View className="mt-6">{children}</View>
          </View>

          {footer ? <View className="mt-6">{footer}</View> : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
