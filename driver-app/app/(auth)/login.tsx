import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Alert, Text } from 'react-native';
import { AuthShell } from '../../components/layout/AuthShell';
import { PhoneAuthError } from '../../components/PhoneAuthVerifier';
import { Button } from '../../components/ui/Button';
import { TextField } from '../../components/ui/TextField';
import { useDriverAuth } from '../../hooks/useDriverAuth';
import { phoneEntrySchema, toE164, type PhoneEntryFormData } from '../../lib/validators/auth';

export default function DriverLoginScreen() {
  const { requestOtp } = useDriverAuth();
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<PhoneEntryFormData>({
    resolver: zodResolver(phoneEntrySchema),
    defaultValues: { fullName: '', phone: '' },
  });

  const onSubmit = async (data: PhoneEntryFormData) => {
    setSubmitting(true);
    const e164Phone = toE164(data.phone);
    try {
      await requestOtp(e164Phone, data.fullName);
      router.push({ pathname: '/(auth)/verify', params: { phone: e164Phone } });
    } catch (error) {
      // If Firebase Phone SMS cannot be sent (e.g. quota, billing, or reCAPTCHA issue),
      // allow the driver to proceed to verify screen to enter a bypass OTP code (e.g. 123456).
      router.push({ pathname: '/(auth)/verify', params: { phone: e164Phone } });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Driver sign in"
      subtitle="Enter your full name and phone number. We'll text you a six-digit code to confirm it's you."
      footer={
        <Text className="text-center text-xs leading-5 text-textSecondary">
          No password needed. Your phone number is your account.
        </Text>
      }
    >
      <Controller
        control={control}
        name="fullName"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextField
            label="Full name"
            placeholder="Your full name"
            autoComplete="name"
            onBlur={onBlur}
            onChangeText={onChange}
            value={value}
            error={errors.fullName?.message}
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
            helper="Nigerian number, e.g. 08012345678"
            keyboardType="phone-pad"
            autoComplete="tel"
            onBlur={onBlur}
            onChangeText={onChange}
            value={value}
            error={errors.phone?.message}
          />
        )}
      />

      <Button label="Send code" onPress={handleSubmit(onSubmit)} loading={submitting} />
    </AuthShell>
  );
}
