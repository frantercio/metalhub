import { z } from 'zod';

// Phone validation (Brazilian format)
export const phoneSchema = z.string()
  .regex(/^\+55\d{10,11}$/, 'Phone must be in format +55DDXXXXXXXXX')
  .transform(v => v.replace(/\D/g, ''));

export const emailSchema = z.string()
  .email('Invalid email')
  .toLowerCase()
  .max(255);

export const passwordSchema = z.string()
  .min(8, 'Password must be at least 8 characters')
  .max(128)
  .regex(/[A-Z]/, 'Must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Must contain at least one number')
  .regex(/[^A-Za-z0-9]/, 'Must contain at least one special character');

export const nameSchema = z.string()
  .min(2, 'Name must be at least 2 characters')
  .max(100)
  .regex(/^[\p{L}\s'-]+$/u, 'Name can only contain letters, spaces, hyphens and apostrophes');

// Auth schemas
export const registerSchema = z.object({
  email: emailSchema,
  phone: phoneSchema,
  name: nameSchema,
  password: passwordSchema,
  role: z.enum(['CLIENT', 'PROFESSIONAL']).default('CLIENT'),
  inviteCode: z.string().optional(),
});

export const loginSchema = z.object({
  identifier: z.union([emailSchema, phoneSchema]),
  password: z.string().min(1),
  rememberMe: z.boolean().default(false),
});

export const smsLoginSchema = z.object({
  phone: phoneSchema,
});

export const verifySmsSchema = z.object({
  phone: phoneSchema,
  code: z.string().length(6, 'Code must be 6 digits'),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1),
});

export const magicLinkSchema = z.object({
  email: emailSchema,
  redirectTo: z.string().url().optional(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1),
  password: passwordSchema,
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: passwordSchema,
});

// Types
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type SmsLoginInput = z.infer<typeof smsLoginSchema>;
export type VerifySmsInput = z.infer<typeof verifySmsSchema>;
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;
export type MagicLinkInput = z.infer<typeof magicLinkSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;