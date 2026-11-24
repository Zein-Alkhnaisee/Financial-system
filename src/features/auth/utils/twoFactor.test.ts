import { describe, expect, it } from 'vitest';
import { encodeQr } from './qrCode.ts';
import {
  buildOtpAuthUri,
  formatSecret,
  isValidBackupCode,
  isValidTotpCode,
  normalizeBackupCode,
  normalizeTotpCode,
} from './twoFactor.ts';
import { generateMockBackupCodes, generateMockSecret } from '../mocks/twoFactor.mock.ts';

describe('أكواد التحقق الثنائي', () => {
  it('كود التطبيق: 6 أرقام فقط، ويقبل الأرقام العربية والمسافات', () => {
    expect(isValidTotpCode('123456')).toBe(true);
    expect(isValidTotpCode('١٢٣ ٤٥٦')).toBe(true);
    expect(normalizeTotpCode('123 456')).toBe('123456');
    expect(isValidTotpCode('12345')).toBe(false);
    expect(isValidTotpCode('12345a')).toBe(false);
    expect(isValidTotpCode('')).toBe(false);
  });

  it('الكود الاحتياطي: 8 أحرف وأرقام بأي حالة وبشرطة أو بدونها', () => {
    expect(isValidBackupCode('4FQ7-K2MZ')).toBe(true);
    expect(isValidBackupCode('4fq7k2mz')).toBe(true);
    expect(normalizeBackupCode('4fq7 k2mz')).toBe('4FQ7K2MZ');
    expect(isValidBackupCode('4FQ7-K2M')).toBe(false);
    expect(isValidBackupCode('4FQ7-K2M!')).toBe(false);
  });

  it('المفتاح والأكواد المولّدة بالصيغة الصحيحة وفريدة', () => {
    expect(generateMockSecret()).toMatch(/^[A-Z2-7]{16}$/);
    expect(formatSecret('JBSWY3DPEHPK3PXP')).toBe('JBSW Y3DP EHPK 3PXP');
    const codes = generateMockBackupCodes();
    expect(codes).toHaveLength(10);
    expect(new Set(codes).size).toBe(10);
    codes.forEach((c) => expect(c).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/));
  });

  it('رابط otpauth يحوي المفتاح نفسه المعروض يدويًا', () => {
    const uri = buildOtpAuthUri('super-a@reemlink.test', 'JBSWY3DPEHPK3PXP');
    expect(uri).toBe('otpauth://totp/Reemlink:super-a%40reemlink.test?secret=JBSWY3DPEHPK3PXP&issuer=Reemlink');
  });
});

describe('encodeQr', () => {
  it('الحجم يتبع الإصدار، وفيه أنماط المواضع الثلاثة وخط التوقيت', () => {
    const m = encodeQr('HELLO');
    expect(m).toHaveLength(21);
    for (const [r, c] of [[0, 0], [0, 14], [14, 0]]) {
      expect(m[r][c] && m[r][c + 6] && m[r + 6][c] && m[r + 6][c + 6]).toBe(true);
      expect(m[r + 3][c + 3]).toBe(true);
      expect(m[r + 1][c + 1]).toBe(false);
    }
    expect(m[6].slice(8, 13)).toEqual([true, false, true, false, true]);
  });

  it('رابط otpauth يُنتج رمزًا أكبر، والنص الطويل جدًا يُرفض', () => {
    const size = encodeQr(buildOtpAuthUri('super-a@reemlink.test', 'JBSWY3DPEHPK3PXP')).length;
    expect(size).toBeGreaterThan(21);
    expect((size - 17) % 4).toBe(0);
    expect(() => encodeQr('x'.repeat(300))).toThrow('qr-data-too-long');
  });
});
