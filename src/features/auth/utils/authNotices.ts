import { AuthApiError } from '../types/auth.types.ts';

/** سياسة القفل المعروضة للأدمن (يفرضها الخادم؛ الأرقام هنا للعرض فقط) */
export const MAX_FAILED_ATTEMPTS = 5;
export const LOCKOUT_MINUTES = 15;

type Tone = 'danger' | 'warning' | 'success' | 'info';

/** كل رسائل شاشات المصادقة، بنصوصها كما في التصاميم المرجعية */
export const AUTH_NOTICES = {
  invalid: {
    tone: 'danger',
    title: 'البريد أو كلمة المرور غير صحيحة',
    body: `تحقق منهما وحاول مرة أخرى. بعد ${MAX_FAILED_ATTEMPTS} محاولات خاطئة يُقفل الدخول ${LOCKOUT_MINUTES} دقيقة.`,
  },
  'rate-limited': {
    tone: 'danger',
    title: 'محاولات كثيرة',
    body: `جرّب مرة أخرى بعد ${LOCKOUT_MINUTES} دقيقة.`,
  },
  suspended: {
    tone: 'warning',
    title: 'حسابك موقوف',
    body: 'تواصل مع السوبر أدمن في شركتك لإعادة تفعيله.',
  },
  'company-suspended': {
    tone: 'warning',
    title: 'الشركة موقوفة',
    body: 'حساب شركتك موقوف حاليًا. تواصل مع إدارة المنصة.',
  },
  'session-expired': {
    tone: 'warning',
    title: 'انتهت جلستك',
    body: 'ادخل من جديد لتكمل. إذا كنت تعبّئ نموذجًا لم يُحفظ، أعد إدخاله بعد الدخول.',
  },
  'password-changed': {
    tone: 'success',
    title: 'تم تغيير كلمة المرور',
    body: 'أُغلقت كل جلساتك. ادخل بكلمة المرور الجديدة.',
  },
  'invite-accepted': {
    tone: 'success',
    title: 'تم إنشاء حسابك',
    body: 'ادخل ببريدك وكلمة المرور التي اخترتها.',
  },
  'logged-out': {
    tone: 'info',
    title: 'سُجّل الخروج',
    body: 'خرجت من هذا الجهاز.',
  },
  unknown: {
    tone: 'danger',
    title: 'تعذّر إكمال الطلب',
    body: 'حاول مرة أخرى بعد قليل.',
  },
  'reset-link-invalid': {
    tone: 'danger',
    title: 'الرابط غير صالح',
    body: 'انتهت صلاحية رابط إعادة التعيين أو استُخدم من قبل. اطلب رابطًا جديدًا.',
  },
  'reset-link-sent': {
    tone: 'success',
    title: 'تحقق من بريدك',
    body: 'إذا كان البريد مسجّلًا لدينا، سنرسل لك رابط إعادة التعيين.',
  },
} as const satisfies Record<string, { tone: Tone; title: string; body: string }>;

export type AuthNoticeKey = keyof typeof AUTH_NOTICES;

/** يُقرأ من location.state عند التحويل لشاشة الدخول (خروج، انتهاء جلسة، تغيير كلمة المرور) */
export function readNotice(state: unknown): AuthNoticeKey | null {
  const key = (state as { notice?: unknown } | null)?.notice;
  return typeof key === 'string' && key in AUTH_NOTICES ? (key as AuthNoticeKey) : null;
}

export function noticeForError(error: unknown): AuthNoticeKey {
  if (!(error instanceof AuthApiError)) return 'unknown';
  switch (error.code) {
    case 'invalid-credentials': return 'invalid';
    case 'rate-limited': return 'rate-limited';
    case 'suspended': return 'suspended';
    case 'company-suspended': return 'company-suspended';
    case 'invalid-token': return 'reset-link-invalid';
    default: return 'unknown';
  }
}
