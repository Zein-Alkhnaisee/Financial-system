export {
  addAmounts,
  compareAmounts,
  fromMinorUnits,
  percentOfAmount,
  subtractAmounts,
  toMinorUnits,
} from '@/utils';

/** يخفي منتصف رقم الهاتف للعرض في نافذة تأكيد OTP (مثل "+963 *** *** 210") */
export function maskPhoneDisplay(phone?: string): string {
  const raw = (phone ?? '+963933765210').trim();
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 6) return '+963 *** *** 210';
  const lastThree = digits.slice(-3);
  const prefixMatch = raw.match(/^\+\d{1,3}/);
  const prefix = prefixMatch ? prefixMatch[0] : `+${digits.slice(0, 3)}`;
  return `${prefix} *** *** ${lastThree}`;
}
