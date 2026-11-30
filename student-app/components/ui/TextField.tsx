import React, { useState } from 'react';
import { Text, TextInput, type TextInputProps, View } from 'react-native';
import { colors } from '../../constants/theme';

interface TextFieldProps extends TextInputProps {
  label: string;
  error?: string;
  hint?: string;
}

export function TextField({ label, error, hint, onFocus, onBlur, ...inputProps }: TextFieldProps) {
  const [focused, setFocused] = useState(false);

  const border = error
    ? 'border-danger'
    : focused
      ? 'border-primaryLight bg-white'
      : 'border-border bg-surfaceCard';

  return (
    <View className="mb-4 w-full">
      <Text className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-textSecondary">
        {label}
      </Text>
      <TextInput
        className={`w-full rounded-xl border px-4 py-3.5 text-[15px] text-textPrimary ${border}`}
        style={{ minHeight: 50 }}
        placeholderTextColor={colors.textSecondary}
        accessibilityLabel={label}
        accessibilityState={{ disabled: inputProps.editable === false }}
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
      {error ? (
        <Text className="mt-1.5 text-xs text-danger">{error}</Text>
      ) : hint ? (
        <Text className="mt-1.5 text-xs text-textSecondary">{hint}</Text>
      ) : null}
    </View>
  );
}
