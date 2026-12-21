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

/** شروط رابط إعادة التعيين (الفيغما 01.04). تعرضها الشاشة كقائمة ويتحقق منها المخطط نفسه */
export const RESET_PASSWORD_RULES: ReadonlyArray<{ id: string; label: string; test: (value: string) => boolean }> = [
  { id: 'length', label: '10 أحرف على الأقل', test: (v) => v.length >= 10 },
  { id: 'case', label: 'أحرف كبيرة وصغيرة', test: (v) => /\p{Lu}/u.test(v) && /\p{Ll}/u.test(v) },
  { id: 'digit', label: 'رقم واحد على الأقل', test: (v) => /\d/.test(toWesternDigits(v)) },
  { id: 'symbol', label: 'رمز خاص (!@#$)', test: (v) => /[^\p{L}\p{N}\s]/u.test(v) },
];

export const resetPasswordSchema = z
  .object({
    password: z.string().refine((v) => RESET_PASSWORD_RULES.every((rule) => rule.test(v)), 'كلمة المرور لا تستوفي كل الشروط'),
    confirm: z.string().min(1, 'أكّد كلمة المرور'),
  })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'كلمتا المرور غير متطابقتين' });

/** أول دخول (01.07): كلمة المرور المؤقتة ثم كلمة جديدة بنفس شروط رابط إعادة التعيين */
export const firstLoginSchema = z
  .object({
    current: z.string().min(1, 'أدخل كلمة المرور المؤقتة'),
    password: z.string().refine((v) => RESET_PASSWORD_RULES.every((rule) => rule.test(v)), '10 أحرف على الأقل، فيها أحرف كبيرة وصغيرة ورقم ورمز'),
    confirm: z.string().min(1, 'أكّد كلمة المرور'),
  })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'كلمتا المرور غير متطابقتين' })
  .refine((v) => v.password !== v.current, { path: ['password'], message: 'اختر كلمة مرور مختلفة عن المؤقتة' });

export const shareholderPhoneSchema = z
  .string()
  .refine((v) => toWesternDigits(v).replace(/\D/g, '').length >= 6, 'أدخل رقم هاتف صالحًا');

export const shareholderOtpSchema = z
  .string()
  .refine((v) => /^\d{6}$/.test(toWesternDigits(v)), 'الرمز مكوّن من 6 أرقام');

/** قبول دعوة الأدمن (05.04): الاسم قابل للتصحيح، وكلمة مرور 8+ فيها حرف ورقم */
export const acceptInviteSchema = z
  .object({
    name: z.string().trim().min(2, 'أدخل الاسم الكامل (حرفان على الأقل)'),
    password: z.string().refine(isValidNewPassword, PASSWORD_HINT),
    confirm: z.string().min(1, 'أكّد كلمة المرور'),
  })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'كلمتا المرور غير متطابقتين' });
