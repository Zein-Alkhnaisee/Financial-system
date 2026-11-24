import { toWesternDigits } from '@/utils';

/** اسم المُصدِر داخل رابط otpauth (لاتيني حتى يبقى الـ QR صغيرًا وتقرأه كل التطبيقات) */
export const TOTP_ISSUER = 'Reemlink';

/** كود التطبيق: 6 أرقام، ويقبل الأرقام العربية الهندية والمسافات */
export const normalizeTotpCode = (value: string): string => toWesternDigits(value).replace(/[\s-]/g, '');
export const isValidTotpCode = (value: string): boolean => /^\d{6}$/.test(normalizeTotpCode(value));

/** الكود الاحتياطي: 8 أحرف وأرقام، يُقبل مع الشرطة أو بدونها وبأي حالة أحرف */
export const normalizeBackupCode = (value: string): string => value.toUpperCase().replace(/[\s-]/g, '');
export const isValidBackupCode = (value: string): boolean => /^[A-Z0-9]{8}$/.test(normalizeBackupCode(value));

/** «JBSWY3DPEHPK3PXP» ← «JBSW Y3DP EHPK 3PXP» */
export const formatSecret = (secret: string): string => secret.match(/.{1,4}/g)?.join(' ') ?? secret;

/** الرابط الذي يمسحه تطبيق المصادقة، ويطابق المفتاح المعروض يدويًا */
export function buildOtpAuthUri(email: string, secret: string): string {
  const issuer = encodeURIComponent(TOTP_ISSUER);
  return `otpauth://totp/${issuer}:${encodeURIComponent(email)}?secret=${secret}&issuer=${issuer}`;
}
