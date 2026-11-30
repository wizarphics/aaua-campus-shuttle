import React, { useState } from 'react';
import { Text, TextInput, type TextInputProps, View } from 'react-native';
import { colors, shadow } from '../../constants/theme';

interface TextFieldProps extends TextInputProps {
  label: string;
  error?: string;
  helper?: string;
}

export function TextField({
  label,
  error,
  helper,
  onFocus,
  onBlur,
  ...inputProps
}: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  const hasError = Boolean(error);
  const borderClass = hasError
    ? 'border-danger'
    : focused
      ? 'border-primaryLight'
      : 'border-borderStrong';

  return (
    <View className="mb-4 w-full">
      <Text className="mb-2 text-sm font-semibold text-textPrimary">{label}</Text>
      <View
        className={`w-full rounded-2xl border bg-surfaceCard ${borderClass}`}
        style={focused ? shadow.card : undefined}
      >
        <TextInput
          className="w-full px-4 py-3.5 text-base text-textPrimary"
          style={{ minHeight: 52 }}
          placeholderTextColor={colors.textSecondary}
          accessibilityLabel={label}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          {...inputProps}
        />
      </View>
      {error ? (
        <Text className="mt-1.5 text-xs font-medium text-danger">{error}</Text>
      ) : helper ? (
        <Text className="mt-1.5 text-xs text-textSecondary">{helper}</Text>
      ) : null}
    </View>
  );
}
