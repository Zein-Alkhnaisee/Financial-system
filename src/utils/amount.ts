const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

/** الحقول تقبل الأرقام العربية (٠-٩) وتحوّلها لغربية */
export function toWesternDigits(input) {
  return String(input ?? '').replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)));
}

/**
 * من نص الحقل إلى مبلغ بخانتين مثل "1500.50"، أو null إذا غير صالح.
 * المبلغ يبقى نصًا، ولا يتحول إلى number أبدًا.
 */
export function normalizeAmountInput(input) {
  const s = toWesternDigits(input).replace(/[,٬\s]/g, '').replace('٫', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const [int, dec = ''] = s.split('.');
  return `${int.replace(/^0+(?=\d)/, '')}.${dec.padEnd(2, '0')}`;
}
