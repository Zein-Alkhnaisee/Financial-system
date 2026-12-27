import { z } from 'zod';

/** حدود الخادم: الاسم 2–100، المعرف 2–40 يبدأ بحرف، اسم السوبر أدمن حتى 100 */
const EMAIL_INVALID = 'البريد الإلكتروني غير صالح';
export const isValidEmail = (value: string) => z.string().email().safeParse(value).success;
const adminName = z.string().trim().max(100, 'الاسم 100 حرف على الأكثر');
const requiredEmail = z.string().trim().min(1, 'أدخل البريد الإلكتروني').email(EMAIL_INVALID);

export const createCompanySchema = z.object({
  name: z.string().trim().min(2, 'أدخل اسم الشركة').max(100, 'اسم الشركة 100 حرف على الأكثر'),
  slug: z.string().trim().regex(/^[a-z][a-z0-9-]{1,39}$/, 'من 2 إلى 40: أحرف إنجليزية صغيرة وأرقام وشرطة (-)، ويبدأ بحرف'),
  superAdminName: adminName.min(1, 'أدخل الاسم الكامل'),
  superAdminEmail: requiredEmail,
});

/** دعوة السوبر أدمن حسب النافذة. الحقل الفارغ يأخذ قيمته من آخر دعوة على الخادم */
export const inviteSchemas = {
  resend: z.object({ superAdminName: adminName, superAdminEmail: z.string() }),
  replace: z.object({ superAdminName: adminName, superAdminEmail: requiredEmail }),
  first: z.object({ superAdminName: adminName.min(1, 'أدخل الاسم الكامل'), superAdminEmail: requiredEmail }),
};

/** استعادة حساب السوبر أدمن: السبب 3–500 كما في الخادم، والإقرار شرط في الواجهة */
export const recoverySchema = z.object({
  newEmail: requiredEmail,
  reason: z.string().trim().min(3, 'اكتب كيف تم التحقق (3 أحرف على الأقل)').max(500, '500 حرف على الأكثر'),
  verified: z.boolean().refine(Boolean, 'لا يمكن متابعة الاستعادة قبل إتمام التحقق الموثوق.'),
});
export type RecoveryForm = z.infer<typeof recoverySchema>;
