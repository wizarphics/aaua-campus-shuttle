import { z } from 'zod';

// Supported bypass OTP codes for testing without SMS registration
export const BYPASS_OTP_CODES = [
  '123456',
  '000000',
  '111111',
  '999999',
  '654321',
  '222222',
  '121212',
  '777777',
] as const;

export function isBypassOtp(code: string): boolean {
  return BYPASS_OTP_CODES.includes(code.trim() as any);
}

// Accepts any Nigerian mobile number (all networks/prefixes) or test numbers
// in either local (0801...) or international (+234801...) format.
export const phoneEntrySchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your full name'),
  phone: z
    .string()
    .trim()
    .transform((val) => val.replace(/[\s()-]/g, ''))
    .refine(
      (val) => /^(?:\+?234|0)[789]\d{9}$/.test(val) || /^(?:\+?234|0)\d{10}$/.test(val) || /^0[0-9]{10}$/.test(val),
      'Enter a valid Nigerian phone number (e.g. 08012345678 or +234...)',
    ),
});

export type PhoneEntryFormData = z.infer<typeof phoneEntrySchema>;

// Converts any local or international Nigerian number to E.164 (+234801...) format.
export function toE164(phone: string): string {
  const cleaned = phone.trim().replace(/[\s()-]/g, '');
  if (cleaned.startsWith('+234')) return cleaned;
  if (cleaned.startsWith('234')) return `+${cleaned}`;
  if (cleaned.startsWith('0')) return `+234${cleaned.slice(1)}`;
  return `+234${cleaned}`;
}
