import { z } from 'zod';
import { toWesternDigits } from '@/utils';

export const loginSchema = z.object({
  email: z.string().min(1, 'أدخل البريد الإلكتروني').email('البريد الإلكتروني غير صالح'),
  password: z.string().min(1, 'أدخل كلمة المرور'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().min(1, 'أدخل البريد الإلكتروني').email('البريد الإلكتروني غير صالح'),
});

export const PASSWORD_HINT = '8 أحرف على الأقل، فيها حرف ورقم.';

/** 8 أحرف على الأقل، فيها حرف ورقم (الأرقام العربية الهندية تُحسب أرقامًا) */
export function isValidNewPassword(value: string): boolean {
  return value.length >= 8 && /\p{L}/u.test(value) && /\d/.test(toWesternDigits(value));
}

export const resetPasswordSchema = z
  .object({
    password: z.string().refine(isValidNewPassword, 'كلمة المرور يجب أن تكون 8 أحرف على الأقل، وفيها حرف ورقم'),
    confirm: z.string().min(1, 'أكّد كلمة المرور'),
  })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'كلمتا المرور غير متطابقتين' });

export const shareholderPhoneSchema = z
  .string()
  .refine((v) => toWesternDigits(v).replace(/\D/g, '').length >= 6, 'أدخل رقم هاتف صالحًا');

export const shareholderOtpSchema = z
  .string()
  .refine((v) => /^\d{6}$/.test(toWesternDigits(v)), 'الرمز مكوّن من 6 أرقام');
