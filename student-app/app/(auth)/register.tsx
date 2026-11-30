import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'expo-router';
import { UserPlus } from 'lucide-react-native';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Alert, Text, View } from 'react-native';
import { AuthShell } from '../../components/layout/AuthShell';
import { Button } from '../../components/ui/Button';
import { TextField } from '../../components/ui/TextField';
import { useAuth } from '../../hooks/useAuth';
import { registerSchema, type RegisterFormData } from '../../lib/validators/auth';

export default function RegisterScreen() {
  const { register: registerStudent } = useAuth();
  const [submitting, setSubmitting] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      matricNumber: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (data: RegisterFormData) => {
    setSubmitting(true);
    try {
      await registerStudent(data);
    } catch (error: any) {
      const message =
        error?.code === 'auth/email-already-in-use'
          ? 'An account with this email already exists.'
          : "Couldn't create your account. Please try again.";
      Alert.alert('Registration failed', message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="Only AAUA students can register here."
      footer={
        <View className="flex-row justify-center">
          <Text className="text-sm text-textSecondary">Already have an account? </Text>
          <Link href="/(auth)/login" asChild>
            <Text className="text-sm font-semibold text-primary">Log in</Text>
          </Link>
        </View>
      }
    >
      <Controller
        control={control}
        name="fullName"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label="Full name"
            placeholder="Tolu Adeyemi"
            onBlur={onBlur}
            onChangeText={onChange}
            value={value}
            error={errors.fullName?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="matricNumber"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label="Matric number"
            placeholder="AAUA/CSC/21/1234"
            autoCapitalize="characters"
            onBlur={onBlur}
            onChangeText={onChange}
            value={value}
            error={errors.matricNumber?.message}
          />
        )}
      />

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
        name="phone"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label="Phone number"
            placeholder="080XXXXXXXX"
            keyboardType="phone-pad"
            onBlur={onBlur}
            onChangeText={onChange}
            value={value}
            error={errors.phone?.message}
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

      <Controller
        control={control}
        name="confirmPassword"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label="Confirm password"
            placeholder="••••••••"
            secureTextEntry
            onBlur={onBlur}
            onChangeText={onChange}
            value={value}
            error={errors.confirmPassword?.message}
          />
        )}
      />

      <View className="mt-2">
        <Button
          label="Create account"
          onPress={handleSubmit(onSubmit)}
          loading={submitting}
          icon={<UserPlus size={18} color="#FFFFFF" />}
        />
      </View>
    </AuthShell>
  );
}
