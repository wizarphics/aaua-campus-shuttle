import React from 'react';
import { ActivityIndicator, Pressable, Text } from 'react-native';
import { colors } from '../../constants/theme';

interface ButtonProps {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'ghost';
  icon?: React.ReactNode;
  size?: 'default' | 'small';
}

export function Button({
  label,
  onPress,
  loading,
  disabled,
  variant = 'primary',
  icon,
  size = 'default',
}: ButtonProps) {
  const isPrimary = variant === 'primary';
  const isGhost = variant === 'ghost';
  const isDisabled = disabled || loading;

  const container =
    variant === 'primary'
      ? 'bg-primary'
      : variant === 'secondary'
        ? 'border border-primary bg-transparent'
        : 'bg-transparent';

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={({ pressed }) => [
        { minHeight: size === 'small' ? 40 : 52 },
        pressed && !isDisabled ? { opacity: 0.82 } : null,
      ]}
      className={`w-full flex-row items-center justify-center gap-2 rounded-2xl px-5 ${
        size === 'small' ? 'py-2' : 'py-3.5'
      } ${container} ${isDisabled ? 'opacity-50' : ''}`}
    >
      {loading ? (
        <ActivityIndicator color={isPrimary ? '#FFFFFF' : colors.primary} />
      ) : (
        <>
          {icon}
          <Text
            className={`${size === 'small' ? 'text-sm' : 'text-[15px]'} font-semibold ${
              isPrimary ? 'text-white' : isGhost ? 'text-primary' : 'text-primary'
            }`}
          >
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}
