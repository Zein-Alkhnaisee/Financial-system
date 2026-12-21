/** بيانات محاكاة للتحقق الثنائي. لا شيء هنا يحمي حسابًا فعليًا. */

/** الكود الذي يقبله التحقق التجريبي من تطبيق المصادقة (الـ Backend سيحسب TOTP الحقيقي) */
export const MOCK_TOTP_CODE = '123456';

/** أكواد احتياطية صالحة لحساب المعاينة عند الدخول (يُستهلك كل كود مرة واحدة) */
export const MOCK_LOGIN_BACKUP_CODES: readonly string[] = ['4FQ7-K2MZ', 'T9CA-6WLE', 'N3RB-8HXP'];

// أبجديتان من 32 حرفًا بالضبط، فلا انحياز عند الاختيار العشوائي من بايت
const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomChars(alphabet: string, length: number): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
}

/** مفتاح تطبيق المصادقة (16 حرف Base32). يُولَّد لكل محاولة ربط ولا يُخزَّن */
export function generateMockSecret(): string {
  return randomChars(BASE32, 16);
}

/** ثمانية أكواد فريدة بصيغة XXXX-XXXX */
export function generateMockBackupCodes(count = 8): string[] {
  const codes = new Set<string>();
  while (codes.size < count) {
    const raw = randomChars(CODE_CHARS, 8);
    codes.add(`${raw.slice(0, 4)}-${raw.slice(4)}`);
  }
  return [...codes];
}
