import { z } from 'zod';
import { PERM, type Permission } from '@/configs/permissions';

const permissionValues = Object.values(PERM) as [Permission, ...Permission[]];

export const inviteAdminSchema = z.object({
  name: z.string().trim().min(2, 'أدخل الاسم الكامل (حرفان على الأقل).'),
  email: z.string().trim().email('أدخل بريدًا إلكترونيًا صحيحًا.'),
  permissions: z.array(z.enum(permissionValues)).min(1, 'اختر صلاحية واحدة على الأقل.'),
});

export const editPermissionsSchema = z.object({
  permissions: z.array(z.enum(permissionValues)).min(1, 'اختر صلاحية واحدة على الأقل.'),
});

export type InviteAdminFormValues = z.infer<typeof inviteAdminSchema>;
export type EditPermissionsFormValues = z.infer<typeof editPermissionsSchema>;
