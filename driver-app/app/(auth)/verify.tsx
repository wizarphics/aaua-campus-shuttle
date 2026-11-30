import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Alert, Pressable, Text, TextInput, View, type TextInputInstance } from 'react-native';
import { shadow } from '../../constants/theme';
import { AuthShell } from '../../components/layout/AuthShell';
import { PhoneAuthError } from '../../components/PhoneAuthVerifier';
import { Button } from '../../components/ui/Button';
import { useDriverAuth } from '../../hooks/useDriverAuth';

const CODE_LENGTH = 6;

export default function VerifyScreen() {
  const { phone } = useLocalSearchParams<{ phone: string }>();
  const { confirmOtp, requestOtp } = useDriverAuth();
  const router = useRouter();

  const [digits, setDigits] = useState<string[]>(Array(CODE_LENGTH).fill(''));
  const [submitting, setSubmitting] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const inputs = useRef<Array<TextInputInstance | null>>([]);

  const code = digits.join('');

  const handleChange = (text: string, index: number) => {
    // If user pastes a multi-digit code (e.g. 123456), fill in the slots
    const cleaned = text.replace(/[^0-9]/g, '');
    if (cleaned.length > 1) {
      const next = [...digits];
      const chars = cleaned.slice(0, CODE_LENGTH).split('');
      for (let i = 0; i < chars.length; i++) {
        next[i] = chars[i];
      }
      setDigits(next);
      const nextFocus = Math.min(chars.length, CODE_LENGTH - 1);
      inputs.current[nextFocus]?.focus();
      return;
    }

    const digit = cleaned.slice(-1);
    const next = [...digits];
    next[index] = digit;
    setDigits(next);

    if (digit && index < CODE_LENGTH - 1) {
      inputs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (key: string, index: number) => {
    if (key === 'Backspace' && !digits[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    }
  };

  const describeOtpError = (error: unknown) => {
    const code = (error as { code?: string }).code;
    if (error instanceof PhoneAuthError && error.message) return error.message;
    if (code === 'auth/invalid-verification-code' || code === 'auth/code-expired') {
      return 'That code has expired or is incorrect. Request a new one.';
    }
    if (code === 'auth/too-many-requests') {
      return 'Too many attempts. Wait a moment and try again.';
    }
    return 'Please check the code and try again.';
  };

  const handleVerify = async () => {
    if (code.length !== CODE_LENGTH) return;
    setSubmitting(true);
    try {
      await confirmOtp(code);
      // Navigation from here is handled by app/_layout.tsx, which routes to
      // /pending-approval or /(tabs) depending on approvalStatus.
    } catch (error) {
      Alert.alert('Incorrect code', describeOtpError(error));
      setDigits(Array(CODE_LENGTH).fill(''));
      inputs.current[0]?.focus();
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!phone) return;
    try {
      await requestOtp(phone, '');
      Alert.alert('Code sent', 'A new code has been sent to your phone.');
    } catch (error) {
      Alert.alert("Couldn't resend", describeOtpError(error));
    }
  };

  return (
    <AuthShell
      title="Enter your code"
      subtitle={`We sent a six-digit code to ${phone ?? 'your phone number'}. It expires shortly, so enter it below.`}
      footer={
        <View className="items-center gap-3">
          <Pressable onPress={handleResend} accessibilityRole="button">
            <Text className="text-sm font-semibold text-primary">Resend code</Text>
          </Pressable>
          <Pressable onPress={() => router.back()} accessibilityRole="button">
            <Text className="text-xs text-textSecondary">Use a different number</Text>
          </Pressable>
        </View>
      }
    >
      <View className="mb-4 items-center rounded-xl bg-surfaceMuted px-3 py-2">
        <Text className="text-center text-xs text-textSecondary">
          Demo / Test bypass code: <Text className="font-semibold text-primary">123456</Text> (or 000000)
        </Text>
      </View>

      <View className="mb-6 flex-row justify-center gap-1.5">
        {digits.map((digit, index) => (
          <TextInput
            key={index}
            ref={(el) => {
              inputs.current[index] = el;
            }}
            value={digit}
            onChangeText={(text) => handleChange(text, index)}
            onKeyPress={({ nativeEvent }) => handleKeyPress(nativeEvent.key, index)}
            onFocus={() => setFocusedIndex(index)}
            onBlur={() => setFocusedIndex(null)}
            keyboardType="number-pad"
            maxLength={1}
            autoFocus={index === 0}
            className={`h-14 w-10 rounded-2xl border bg-surfaceCard text-center text-xl font-semibold text-textPrimary ${
              focusedIndex === index
                ? 'border-primaryLight'
                : digit
                  ? 'border-primary'
                  : 'border-borderStrong'
            }`}
            style={focusedIndex === index ? shadow.card : undefined}
            accessibilityLabel={`Digit ${index + 1} of ${CODE_LENGTH}`}
          />
        ))}
      </View>

      <Button
        label="Verify and continue"
        onPress={handleVerify}
        loading={submitting}
        disabled={code.length !== CODE_LENGTH}
      />
    </AuthShell>
  );
}
