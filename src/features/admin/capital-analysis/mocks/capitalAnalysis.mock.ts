import type { Currency } from '@/types/money';
import type { RawCapitalEntry } from '../types/capitalAnalysis.types.ts';
import { fromMinorUnits } from '../utils/capitalAnalysisMath.ts';

const FIRST_NAMES = [
  'طارق', 'نديم', 'منى', 'فادي', 'سمير', 'هالة', 'رامز', 'نوال', 'زياد', 'مرام',
  'وليد', 'سها', 'نبيل', 'ريما', 'أنس', 'لمى', 'ماجد', 'عبير', 'رامي', 'ياسمين',
  'عماد', 'لارا', 'غسان', 'جود', 'بلال', 'تالا', 'سعيد', 'روان', 'حاتم', 'نهى',
];

const LAST_NAMES = [
  'المنصور', 'الشهابي', 'الخطيب', 'الأحمد', 'الرفاعي', 'السالم', 'العوض', 'الحمدان',
  'القاسم', 'الحلبي', 'الدمشقي', 'العمري', 'الشامي', 'الناصر', 'الصباغ', 'البكور',
  'الحجار', 'المصري', 'العبد', 'الجابر', 'الخالد', 'الزهراني', 'العيسى', 'النعيمي',
];

/**
 * يبني 102 مساهمًا إضافيًا لعملة الدولار بمجموع دقيق 1,476,550.00 (147,655,000 سنت)
 * وبترتيب تنازلي يبدأ أقل من المساهم العاشر (17,500.00) ليطابق المجموع 1,780,500.00 لـ 112 مساهمًا.
 */
function buildRemainingUsdEntries(): RawCapitalEntry[] {
  const count = 102;
  const targetMinor = 147_655_000n; // 1,476,550.00
  const baseMinor = 1_700_000n; // 17,000.00
  const stepMinor = 5_000n; // -50.00 per rank -> ranges 17,000.00 down to 11,950.00

  const rawMinors: bigint[] = [];
  let sum = 0n;
  for (let i = 0; i < count; i += 1) {
    const val = baseMinor - BigInt(i) * stepMinor;
    rawMinors.push(val);
    sum += val;
  }

  // تعديل بسيط متدرج في النهاية لضبط المجموع بدقة على 1,476,550.00 دون الإخلال بالترتيب التنازلي
  const diff = targetMinor - sum; // +1,030,000n (+10,300.00) -> +100.00 لكل واحد + 100.00 للأول
  const perRow = diff / BigInt(count);
  const extra = diff % BigInt(count);

  return rawMinors.map((val, i) => {
    const adjusted = val + perRow + (BigInt(i) < extra ? 1n : 0n);
    const first = FIRST_NAMES[i % FIRST_NAMES.length];
    const last = LAST_NAMES[Math.floor(i / 4) % LAST_NAMES.length];
    return {
      id: `usd-sh-${i + 11}`,
      name: `${first} ${last}`,
      accountNumber: String(101000410 + i),
      capital: fromMinorUnits(adjusted),
    };
  });
}

const MOCK_USD_TOP_TEN: RawCapitalEntry[] = [
  { id: 'usd-sh-1', name: 'عمر الشامي', accountNumber: '101000118', capital: '60000.00' },
  { id: 'usd-sh-2', name: 'سامر خليل', accountNumber: '101000012', capital: '45000.00' },
  { id: 'usd-sh-3', name: 'ماهر العلي', accountNumber: '101000301', capital: '38500.00' },
  { id: 'usd-sh-4', name: 'ريم العبدالله', accountNumber: '101000288', capital: '32000.00' },
  { id: 'usd-sh-5', name: 'كريم الصالح', accountNumber: '101000176', capital: '27250.00' },
  { id: 'usd-sh-6', name: 'دانا مراد', accountNumber: '101000342', capital: '24000.00' },
  { id: 'usd-sh-7', name: 'وسيم حداد', accountNumber: '101000214', capital: '21800.00' },
  { id: 'usd-sh-8', name: 'طارق المنصور', accountNumber: '101000195', capital: '19500.00' },
  { id: 'usd-sh-9', name: 'لينا يوسف', accountNumber: '101000097', capital: '18400.00' },
  { id: 'usd-sh-10', name: 'باسل يونس', accountNumber: '101000371', capital: '17500.00' },
];

const MOCK_EUR_ENTRIES: RawCapitalEntry[] = [
  {
    id: 'eur-sh-1',
    name: 'لينا يوسف',
    accountNumber: '101000097',
    capital: '25500.00',
    inWithdrawalGrace: { amount: '5000.00', maturesAt: '2026-12-13' },
  },
  { id: 'eur-sh-2', name: 'هبة النجار', accountNumber: '101000155', capital: '15000.00' },
  { id: 'eur-sh-3', name: 'سلمى عيد', accountNumber: '101000229', capital: '9000.00' },
  { id: 'eur-sh-4', name: 'جورج خوري', accountNumber: '101000271', capital: '6500.00' },
  { id: 'eur-sh-5', name: 'مها سعيد', accountNumber: '101000314', capital: '4000.00' },
];

const MOCK_GOLD_ENTRIES: RawCapitalEntry[] = [
  { id: 'gold-sh-1', name: 'أحمد زيدان', accountNumber: '101000233', capital: '360.00' },
  { id: 'gold-sh-2', name: 'ليلى منصور', accountNumber: '101000318', capital: '250.00' },
  { id: 'gold-sh-3', name: 'نور قاسم', accountNumber: '101000402', capital: '120.00' },
  { id: 'gold-sh-4', name: 'سارة الخطيب', accountNumber: '101000356', capital: '95.00' },
  { id: 'gold-sh-5', name: 'باسل يونس', accountNumber: '101000371', capital: '60.00' },
  { id: 'gold-sh-6', name: 'ديما فارس', accountNumber: '101000295', capital: '55.00' },
  { id: 'gold-sh-7', name: 'عمر الشامي', accountNumber: '101000118', capital: '50.00' },
  { id: 'gold-sh-8', name: 'حسام ناصر', accountNumber: '101000384', capital: '45.00' },
  { id: 'gold-sh-9', name: 'نديم الأحمد', accountNumber: '101000391', capital: '40.00' },
  { id: 'gold-sh-10', name: 'منى الرفاعي', accountNumber: '101000408', capital: '36.00' },
  { id: 'gold-sh-11', name: 'فادي الحلبي', accountNumber: '101000412', capital: '32.00' },
  { id: 'gold-sh-12', name: 'هالة السالم', accountNumber: '101000419', capital: '28.00' },
  { id: 'gold-sh-13', name: 'رامز العمري', accountNumber: '101000425', capital: '25.00' },
  { id: 'gold-sh-14', name: 'نوال الصباغ', accountNumber: '101000431', capital: '22.00' },
  { id: 'gold-sh-15', name: 'زياد البكور', accountNumber: '101000438', capital: '18.00' },
  { id: 'gold-sh-16', name: 'مرام الحجار', accountNumber: '101000444', capital: '14.00' },
];

export const MOCK_CAPITAL_BY_CURRENCY: Record<Currency, readonly RawCapitalEntry[]> = {
  USD: [...MOCK_USD_TOP_TEN, ...buildRemainingUsdEntries()],
  EUR: MOCK_EUR_ENTRIES,
  GOLD: MOCK_GOLD_ENTRIES,
};

/** أرباح موزَّعة فعليًا (محاكاة). مجموع كل عملة يطابق إطار 07.01 عند الفترة الافتراضية */
export const MOCK_DISTRIBUTED_PROFITS: ReadonlyArray<{ date: string; currency: Currency; amount: string }> = [
  { date: '2026-03-01', currency: 'USD', amount: '31000.00' },
  { date: '2026-06-01', currency: 'USD', amount: '30100.07' },
  { date: '2026-09-01', currency: 'USD', amount: '32000.00' },
  { date: '2026-03-01', currency: 'EUR', amount: '2000.00' },
  { date: '2026-06-01', currency: 'EUR', amount: '1712.93' },
  { date: '2026-09-01', currency: 'EUR', amount: '2000.00' },
  { date: '2026-03-01', currency: 'GOLD', amount: '10.40' },
  { date: '2026-06-01', currency: 'GOLD', amount: '10.50' },
  { date: '2026-09-01', currency: 'GOLD', amount: '10.50' },
];
