import {
  forgotPasswordSchema,
  isValidNewPassword,
  loginSchema,
  resetPasswordSchema,
  shareholderOtpSchema,
  shareholderPhoneSchema,
} from './authSchemas.ts';
import { AuthApiError } from '../types/auth.types.ts';
import { AUTH_NOTICES, noticeForError, readNotice } from '../utils/authNotices.ts';

describe('isValidNewPassword', () => {
  it('يرفض أقل من 8 أحرف', () => expect(isValidNewPassword('abc12')).toBe(false));
  it('يرفض بدون رقم', () => expect(isValidNewPassword('abcdefgh')).toBe(false));
  it('يرفض بدون حرف', () => expect(isValidNewPassword('12345678')).toBe(false));
  it('يقبل حرفًا ورقمًا', () => expect(isValidNewPassword('abcdefg1')).toBe(true));
  it('يقبل الأرقام العربية الهندية', () => expect(isValidNewPassword('كلمةمرور١')).toBe(true));
});

describe('authSchemas', () => {
  it('الدخول يطلب بريدًا صالحًا وكلمة مرور', () => {
    expect(loginSchema.safeParse({ email: 'a@b.co', password: 'x' }).success).toBe(true);
    expect(loginSchema.safeParse({ email: 'bad', password: 'x' }).success).toBe(false);
    expect(loginSchema.safeParse({ email: 'a@b.co', password: '' }).success).toBe(false);
  });
  it('نسيت كلمة المرور يطلب بريدًا صالحًا', () => {
    expect(forgotPasswordSchema.safeParse({ email: 'a@b.co' }).success).toBe(true);
    expect(forgotPasswordSchema.safeParse({ email: '' }).success).toBe(false);
  });
  it('التأكيد يجب أن يطابق كلمة المرور', () => {
    expect(resetPasswordSchema.safeParse({ password: 'Abcdefg1!x', confirm: 'Abcdefg1!x' }).success).toBe(true);
    expect(resetPasswordSchema.safeParse({ password: 'abcdefg1', confirm: 'abcdefg1' }).success).toBe(false);
    const mismatch = resetPasswordSchema.safeParse({ password: 'Abcdefg1!x', confirm: 'Abcdefg1!y' });
    expect(mismatch.success).toBe(false);
  });
  it('دخول المساهم يتحقق من رقم الهاتف ورمز OTP من 6 أرقام', () => {
    expect(shareholderPhoneSchema.safeParse('+963944123456').success).toBe(true);
    expect(shareholderPhoneSchema.safeParse('123').success).toBe(false);
    expect(shareholderOtpSchema.safeParse('123456').success).toBe(true);
    expect(shareholderOtpSchema.safeParse('١٢٣٤٥٦').success).toBe(true);
    expect(shareholderOtpSchema.safeParse('1234').success).toBe(false);
  });
});

describe('authNotices', () => {
  it('يحوّل أخطاء الـ API لرسائلها', () => {
    expect(noticeForError(new AuthApiError('invalid-credentials'))).toBe('invalid');
    expect(noticeForError(new AuthApiError('rate-limited'))).toBe('rate-limited');
    expect(noticeForError(new AuthApiError('suspended'))).toBe('suspended');
    expect(noticeForError(new Error('x'))).toBe('unknown');
  });
  it('يقرأ الرسالة من state الصحيح فقط', () => {
    expect(readNotice({ notice: 'logged-out' })).toBe('logged-out');
    expect(readNotice({ notice: 'nope' })).toBeNull();
    expect(readNotice(null)).toBeNull();
    expect(Object.keys(AUTH_NOTICES)).toContain('session-expired');
  });
});
