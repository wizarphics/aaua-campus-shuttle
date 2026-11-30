import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'expo-router';
import { ArrowRight } from 'lucide-react-native';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Alert, Text, View } from 'react-native';
import { AuthShell } from '../../components/layout/AuthShell';
import { Button } from '../../components/ui/Button';
import { TextField } from '../../components/ui/TextField';
import { useAuth } from '../../hooks/useAuth';
import { loginSchema, type LoginFormData } from '../../lib/validators/auth';

export default function LoginScreen() {
  const { login } = useAuth();
  const [submitting, setSubmitting] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (data: LoginFormData) => {
    setSubmitting(true);
    try {
      await login(data.email, data.password);
      // Navigation on success is handled by app/_layout.tsx reacting to the
      // auth state change — no explicit router.replace needed here.
    } catch (error: any) {
      const message =
        error?.message === 'account-deactivated'
          ? 'This account has been deactivated. Contact transport administration.'
          : "Check your email and password and try again.";
      Alert.alert("Couldn't log in", message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in to find your next campus shuttle."
      footer={
        <View className="items-center gap-3">
          <View className="flex-row justify-center">
            <Text className="text-sm text-textSecondary">New student? </Text>
            <Link href="/(auth)/register" asChild>
              <Text className="text-sm font-semibold text-primary">Create an account</Text>
            </Link>
          </View>
        </View>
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

      <Controller
        control={control}
        name="password"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label="Password"
            placeholder="••••••••"
            secureTextEntry
            onBlur={onBlur}
            onChangeText={onChange}
            value={value}
            error={errors.password?.message}
          />
        )}
      />

      <View className="mb-6 items-end">
        <Link href="/(auth)/forgot-password" asChild>
          <Text className="text-xs font-semibold text-primary">Forgot password?</Text>
        </Link>
      </View>

      <Button
        label="Log in"
        onPress={handleSubmit(onSubmit)}
        loading={submitting}
        icon={<ArrowRight size={18} color="#FFFFFF" />}
      />
      <Text className="mt-4 text-center text-[11px] text-textSecondary">
        Transport made simple for AAUA students.
      </Text>
    </AuthShell>
  );
}
