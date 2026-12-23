import { z } from 'zod';

export const createCompanySchema = z.object({
  name: z.string().trim().min(2, 'أدخل اسم الشركة'),
  slug: z.string().trim().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'أحرف إنجليزية صغيرة وأرقام وشرطة (-) فقط'),
  superAdminName: z.string().trim().min(2, 'أدخل الاسم الكامل'),
  superAdminEmail: z.string().trim().min(1, 'أدخل البريد الإلكتروني').email('البريد الإلكتروني غير صالح'),
});
