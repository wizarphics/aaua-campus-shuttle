import React from 'react';
import { ActivityIndicator, Pressable, Text } from 'react-native';
import { colors, shadow } from '../../constants/theme';

interface ButtonProps {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'danger';
}

export function Button({
  label,
  onPress,
  loading,
  disabled,
  variant = 'primary',
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const isSecondary = variant === 'secondary';

  const containerClass = isSecondary
    ? 'border border-borderStrong bg-surfaceCard'
    : variant === 'danger'
      ? 'bg-danger'
      : 'bg-primary';
  const labelClass = isSecondary ? 'text-primary' : 'text-white';
  const indicatorColor = isSecondary ? colors.primary : '#FFFFFF';

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled }}
      className={`w-full flex-row items-center justify-center rounded-2xl px-5 py-3.5 ${containerClass} ${
        isDisabled ? 'opacity-60' : ''
      }`}
      style={[{ minHeight: 52 }, isSecondary ? undefined : shadow.card]}
    >
      {loading ? (
        <ActivityIndicator color={indicatorColor} />
      ) : (
        <Text className={`text-[15px] font-semibold ${labelClass}`}>{label}</Text>
      )}
    </Pressable>
  );
}
