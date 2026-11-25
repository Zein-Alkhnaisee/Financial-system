import { toWesternDigits } from '@/utils';

/** يحوّل مبلغًا نصيًا بخانتين عشريتين (مثل "1113.74") إلى أصغر وحدة عبر BigInt دون أي float */
export function toMinorUnits(value: string): bigint {
  const cleaned = toWesternDigits(value).replace(/[,٬\s]/g, '').replace('٫', '.').trim();
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return 0n;
  const [intPart = '0', decPart = ''] = cleaned.split('.');
  return BigInt(intPart) * 100n + BigInt(decPart.padEnd(2, '0').slice(0, 2));
}

/** يحوّل أصغر وحدة (BigInt) إلى مبلغ نصي بخانتين عشريتين مثل "500.00" */
export function fromMinorUnits(minor: bigint): string {
  const safe = minor < 0n ? 0n : minor;
  const intPart = safe / 100n;
  const decPart = (safe % 100n).toString().padStart(2, '0');
  return `${intPart.toString()}.${decPart}`;
}

/** يقارن مبلغين نصيين: -1 إذا a < b، 0 إذا متساويان، 1 إذا a > b */
export function compareAmounts(a: string, b: string): -1 | 0 | 1 {
  const am = toMinorUnits(a);
  const bm = toMinorUnits(b);
  if (am < bm) return -1;
  if (am > bm) return 1;
  return 0;
}

/** طرح مبلغين نصيين دون النزول تحت الصفر */
export function subtractAmounts(base: string, minus: string): string {
  const diff = toMinorUnits(base) - toMinorUnits(minus);
  return fromMinorUnits(diff > 0n ? diff : 0n);
}

/** جمع مبلغين نصيين */
export function addAmounts(a: string, b: string): string {
  return fromMinorUnits(toMinorUnits(a) + toMinorUnits(b));
}

/** حساب نسبة مئوية (مثل 25 أو 50 أو 100) من مبلغ نصي عبر BigInt (تقريب للأسفل لأقرب سنت حتى لا يتجاوز المتاح) */
export function percentOfAmount(amount: string, percent: number): string {
  if (percent >= 100) return fromMinorUnits(toMinorUnits(amount));
  const minor = toMinorUnits(amount);
  const result = (minor * BigInt(percent)) / 100n;
  return fromMinorUnits(result);
}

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
