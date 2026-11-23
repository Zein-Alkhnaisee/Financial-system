/**
 * حساب المحاكاة فقط: مبالغ نصية بخانتين ← وحدات صغرى صحيحة (BigInt) ← نص.
 * لا number ولا parseFloat ولا toFixed. الـ Backend هو من يحسب الأرصدة فعليًا.
 */
export function toMinor(amount: string): bigint {
  const negative = amount.startsWith('-');
  const [int = '0', dec = ''] = amount.replace('-', '').split('.');
  const minor = BigInt(int) * 100n + BigInt(dec.padEnd(2, '0').slice(0, 2));
  return negative ? -minor : minor;
}

export function fromMinor(minor: bigint): string {
  const negative = minor < 0n;
  const abs = negative ? -minor : minor;
  const text = `${abs / 100n}.${String(abs % 100n).padStart(2, '0')}`;
  return negative ? `-${text}` : text;
}
