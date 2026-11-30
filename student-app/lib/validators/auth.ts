import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Enter your full name'),
    matricNumber: z
      .string()
      .trim()
      .min(5, 'Enter a valid matric number')
      .regex(/^[A-Za-z0-9/]+$/, 'Matric number contains invalid characters'),
    email: z.string().trim().email('Enter a valid email address'),
    phone: z
      .string()
      .trim()
      .transform((val) => val.replace(/[\s()-]/g, ''))
      .refine(
        (val) => /^(?:\+?234|0)[789]\d{9}$/.test(val) || /^(?:\+?234|0)\d{10}$/.test(val) || /^0[0-9]{10}$/.test(val),
        'Enter a valid Nigerian phone number (e.g. 08012345678 or +234...)',
      ),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  });

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
});

export type LoginFormData = z.infer<typeof loginSchema>;
export type RegisterFormData = z.infer<typeof registerSchema>;
export type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>;
