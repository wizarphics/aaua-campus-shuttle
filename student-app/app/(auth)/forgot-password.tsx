import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'expo-router';
import { ArrowRight, MailCheck } from 'lucide-react-native';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Text, View } from 'react-native';
import { AuthShell } from '../../components/layout/AuthShell';
import { Button } from '../../components/ui/Button';
import { TextField } from '../../components/ui/TextField';
import { colors, shadow } from '../../constants/theme';
import { useAuth } from '../../hooks/useAuth';
import { forgotPasswordSchema, type ForgotPasswordFormData } from '../../lib/validators/auth';

export default function ForgotPasswordScreen() {
  const { resetPassword } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = async (data: ForgotPasswordFormData) => {
    setSubmitting(true);
    try {
      await resetPassword(data.email);
      setSent(true);
    } catch (error) {
      // Deliberately generic: don't reveal whether an email is registered.
      setSent(true);
    } finally {
      setSubmitting(false);
    }
  };

  if (sent) {
    return (
      <View className="flex-1 items-center justify-center bg-surface px-6">
        <View className="h-16 w-16 items-center justify-center rounded-3xl bg-primarySoft" style={shadow.card}>
          <MailCheck size={30} color={colors.primary} />
        </View>
        <Text className="mt-5 text-xl font-semibold text-textPrimary">Check your email</Text>
        <Text className="mt-2 max-w-[300px] text-center text-sm leading-5 text-textSecondary">
          If an account exists for that address, we've sent a link to reset your password.
        </Text>
        <Link href="/(auth)/login" asChild>
          <Text className="mt-8 text-sm font-semibold text-primary">Back to login</Text>
        </Link>
      </View>
    );
  }

  return (
    <AuthShell
      title="Reset your password"
      subtitle="Enter your registered email and we'll send you a reset link."
      footer={
        <Link href="/(auth)/login" asChild>
          <Text className="text-center text-sm font-semibold text-primary">Back to login</Text>
        </Link>
      }
    >
      <Controller
        control={control}
        name="email"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label="Email"
            placeholder="name@student.aaua.edu.ng"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            onBlur={onBlur}
            onChangeText={onChange}
            value={value}
            error={errors.email?.message}
          />
        )}
      />

      <Button
        label="Send reset link"
        onPress={handleSubmit(onSubmit)}
        loading={submitting}
        icon={<ArrowRight size={18} color="#FFFFFF" />}
      />
    </AuthShell>
  );
}
