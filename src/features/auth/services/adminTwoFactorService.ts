import { env } from '@/configs/env';
import { mockAdminSession } from '@/mocks/adminSessions.mock';
import {
  BACKUP_CODES_TOTAL,
  getTwoFactorAccount,
  markTwoFactorDisabled,
  markTwoFactorEnabled,
  resetTwoFactorAccountsMock,
  updateTwoFactorAccount,
  type TwoFactorAccountState,
} from '../mocks/twoFactorAccount.mock.ts';
import {
  MOCK_LOGIN_BACKUP_CODES,
  MOCK_TOTP_CODE,
  generateMockBackupCodes,
  generateMockSecret,
} from '../mocks/twoFactor.mock.ts';
import { AuthApiError, type AdminSession, type TwoFactorSetupData } from '../types/auth.types.ts';
import { MAX_FAILED_ATTEMPTS } from '../utils/authNotices.ts';
import { normalizeBackupCode, normalizeTotpCode } from '../utils/twoFactor.ts';

const wait = (ms = 400) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * محاكاة واجهة فقط. لا تحقق حقيقي من TOTP ولا حظر حقيقي ولا إغلاق جلسات ولا سجل تدقيق.
 * في وضع المعاينة (VITE_USE_MOCKS=true):
 * - كود التطبيق الصحيح 123456 (أي كود آخر خطأ، و5 أخطاء تقفل التحدّي)
 * - أكواد احتياطية صالحة للدخول: 4FQ7-K2MZ و T9CA-6WLE و N3RB-8HXP (كل كود مرة واحدة)
 * TODO(F5): ربط الدوال بالـ API الفعلي. بدونه (VITE_USE_MOCKS=false) تفشل كلها بخطأ unknown.
 */
interface Challenge {
  email: string;
  kind: 'login' | 'setup';
  failed: number;
  secret?: string;
  backupCodes?: string[];
}

const challenges = new Map<string, Challenge>();
const usedBackupCodes = new Set<string>();

/** يُستخدم في الاختبارات لإعادة حالة المحاكاة */
export function resetTwoFactorMockState() {
  challenges.clear();
  usedBackupCodes.clear();
  resetTwoFactorAccountsMock();
}

/** تُستدعى من loginAdmin بعد نجاح كلمة المرور */
export function createTwoFactorChallenge(email: string, kind: Challenge['kind']): string {
  const id = crypto.randomUUID();
  challenges.set(id, { email, kind, failed: 0 });
  return id;
}

function requireChallenge(id: string, kind: Challenge['kind']): Challenge {
  const challenge = challenges.get(id);
  if (!challenge || challenge.kind !== kind) throw new AuthApiError('invalid-token');
  return challenge;
}

function fail(challenge: Challenge, code: 'invalid-code' | 'invalid-backup-code'): never {
  challenge.failed += 1;
  if (challenge.failed >= MAX_FAILED_ATTEMPTS) throw new AuthApiError('rate-limited');
  throw new AuthApiError(code, MAX_FAILED_ATTEMPTS - challenge.failed);
}

function guardLocked(challenge: Challenge) {
  if (challenge.failed >= MAX_FAILED_ATTEMPTS) throw new AuthApiError('rate-limited');
}

function issueSession(id: string, challenge: Challenge): AdminSession {
  challenges.delete(id);
  return mockAdminSession(challenge.email);
}

export async function verifyTotpCode(challengeId: string, code: string): Promise<AdminSession> {
  if (!env.useMocks) throw new AuthApiError('unknown');
  await wait();
  const challenge = requireChallenge(challengeId, 'login');
  guardLocked(challenge);
  if (normalizeTotpCode(code) !== MOCK_TOTP_CODE) fail(challenge, 'invalid-code');
  return issueSession(challengeId, challenge);
}

export async function verifyBackupCode(challengeId: string, code: string): Promise<AdminSession> {
  if (!env.useMocks) throw new AuthApiError('unknown');
  await wait();
  const challenge = requireChallenge(challengeId, 'login');
  guardLocked(challenge);
  const normalized = normalizeBackupCode(code);
  const valid = MOCK_LOGIN_BACKUP_CODES.some((c) => normalizeBackupCode(c) === normalized) && !usedBackupCodes.has(normalized);
  if (!valid) fail(challenge, 'invalid-backup-code');
  usedBackupCodes.add(normalized);
  return issueSession(challengeId, challenge);
}

/** يجهّز مفتاح الربط للمستخدم. الاستدعاء المتكرر يرجع المفتاح نفسه */
export async function beginTwoFactorSetup(challengeId: string): Promise<TwoFactorSetupData> {
  if (!env.useMocks) throw new AuthApiError('unknown');
  await wait(300);
  const challenge = requireChallenge(challengeId, 'setup');
  challenge.secret ??= generateMockSecret();
  return { secret: challenge.secret };
}

/** يؤكد الربط بكود من التطبيق ويرجع الأكواد الاحتياطية (تُعرض مرة واحدة) */
export async function confirmTwoFactorSetup(challengeId: string, code: string): Promise<{ backupCodes: string[] }> {
  if (!env.useMocks) throw new AuthApiError('unknown');
  await wait();
  const challenge = requireChallenge(challengeId, 'setup');
  guardLocked(challenge);
  if (!challenge.secret) throw new AuthApiError('invalid-token');
  if (normalizeTotpCode(code) !== MOCK_TOTP_CODE) fail(challenge, 'invalid-code');
  challenge.backupCodes ??= generateMockBackupCodes();
  return { backupCodes: [...challenge.backupCodes] };
}

/** ينهي الإعداد بعد حفظ الأكواد: يصير التحقق الثنائي مفعّلًا لهذا الحساب. لا تصدر جلسة هنا (المستخدم داخل أصلًا) */
export async function completeTwoFactorSetup(challengeId: string): Promise<void> {
  if (!env.useMocks) throw new AuthApiError('unknown');
  await wait(300);
  const challenge = requireChallenge(challengeId, 'setup');
  if (!challenge.backupCodes) throw new AuthApiError('invalid-token');
  challenges.delete(challengeId);
  markTwoFactorEnabled(challenge.email);
}

export type TwoFactorStatus = TwoFactorAccountState;

/** حالة التحقق الثنائي لحساب المستخدم الحالي (الحالات الثلاث منفصلة) */
export async function getTwoFactorStatus(email: string): Promise<TwoFactorStatus> {
  if (!env.useMocks) throw new AuthApiError('unknown');
  await wait(200);
  return getTwoFactorAccount(email);
}

/** تبدأ المستخدم المسجّل في ربط التطبيق من إعدادات الأمان. لا تُصدر جلسة ولا تمس الدخول الحالي */
export async function startTwoFactorSetup(email: string): Promise<string> {
  if (!env.useMocks) throw new AuthApiError('unknown');
  await wait(200);
  if (getTwoFactorAccount(email).enabled) throw new AuthApiError('unknown');
  return createTwoFactorChallenge(email, 'setup');
}

/** تُستدعى عند «لاحقًا» أو «فعّل الآن» في توصية أول دخول: تُغلق نهائيًا لهذا المستخدم */
export async function dismissTwoFactorRecommendation(email: string): Promise<void> {
  if (!env.useMocks) throw new AuthApiError('unknown');
  await wait(150);
  updateTwoFactorAccount(email, { recommendationDismissed: true });
}

/** تعطيل التحقق الثنائي: يتطلب كود التطبيق الحالي. بعده يرجع الدخول بكلمة المرور فقط */
export async function disableTwoFactor(email: string, code: string): Promise<void> {
  if (!env.useMocks) throw new AuthApiError('unknown');
  await wait();
  if (normalizeTotpCode(code) !== MOCK_TOTP_CODE) throw new AuthApiError('invalid-code');
  markTwoFactorDisabled(email);
}

/** إعادة تعيين من أدمن مخوّل: يتوقف الربط وتتوقف الأكواد الاحتياطية، ولا يُفرض ربط جديد عند الدخول القادم */
export function resetTwoFactorForAccount(email: string): void {
  markTwoFactorDisabled(email);
}

/** من الملف الشخصي: يتطلب كود التطبيق الحالي، ويبطل الأكواد القديمة كلها ويرجع مجموعة جديدة (تُعرض مرة واحدة) */
export async function regenerateBackupCodes(code: string, email?: string): Promise<string[]> {
  if (!env.useMocks) throw new AuthApiError('unknown');
  await wait();
  if (normalizeTotpCode(code) !== MOCK_TOTP_CODE) throw new AuthApiError('invalid-code');
  if (email) updateTwoFactorAccount(email, { backupCodesRemaining: BACKUP_CODES_TOTAL });
  return generateMockBackupCodes();
}
