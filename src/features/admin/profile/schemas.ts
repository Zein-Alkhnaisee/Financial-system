import { z } from 'zod';
import { isValidNewPassword } from '../auth/schemas.ts';

export const CHANGE_PASSWORD_HINT = '8 أحرف على الأقل، فيها حرف ورقم، ومختلفة عن الحالية.';
export const WRONG_CURRENT_PASSWORD = 'كلمة المرور الحالية غير صحيحة.';

export const changePasswordSchema = z
    .object({
        current: z.string().min(1, 'أدخل كلمة المرور الحالية'),
        password: z.string().refine(isValidNewPassword, 'كلمة المرور يجب أن تكون 8 أحرف على الأقل، وفيها حرف ورقم'),
        confirm: z.string().min(1, 'أكّد كلمة المرور الجديدة'),
    })
    .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'كلمتا المرور غير متطابقتين' })
    .refine((v) => v.password !== v.current, { path: ['password'], message: 'كلمة المرور الجديدة يجب أن تختلف عن الحالية' });

export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;