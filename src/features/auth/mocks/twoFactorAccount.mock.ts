/**
 * حالة التحقق الثنائي لكل حساب (محاكاة فقط): لا تحمي حسابًا فعليًا، والـ Backend هو المصدر الحقيقي لها.
 * ثلاث حالات منفصلة لكل مستخدم:
 * - enabled: التحقق الثنائي مفعّل الآن (غير المضبوط = معطّل) (يُطلب كود عند الدخول)
 * - setupCompleted: اكتمل الربط وحُفظت الأكواد الاحتياطية
 * - recommendationDismissed: أُغلقت توصية أول دخول (تخطّي أو تفعيل). تبقى بعد الخروج والدخول من جديد
 * تُحفظ في localStorage (مفتاح لكل بريد) حتى تبقى بعد تسجيل الخروج. بدونه تُحفظ في الذاكرة.
 * TODO(F5): تُجلب وتُحدَّث من الـ API الفعلي (حالة الحساب + تجاهل التوصية).
 */
export interface TwoFactorAccountState {
  enabled: boolean;
  setupCompleted: boolean;
  recommendationDismissed: boolean;
  /** تاريخ الربط (YYYY-MM-DD) أو null إن لم يُفعَّل */
  boundAt: string | null;
  backupCodesRemaining: number;
  backupCodesTotal: number;
}

export const TWO_FACTOR_ACCOUNTS_STORAGE_KEY = 'reemlink-mock-2fa-accounts';
export const BACKUP_CODES_TOTAL = 8;

/** تاريخ الربط الابتدائي لحسابات المعاينة المفعّلة صراحةً (يُستخدم أيضًا للتعرف على السجلات القديمة) */
const SEED_BOUND_AT = '2026-06-14';

/**
 * القيم الابتدائية لكل حساب معاينة. المصدر الوحيد لحالة الحساب قبل أي حفظ، ولا تُستنتج أبدًا من اسم الحساب أو بادئة بريده.
 * أي حساب غير مذكور هنا (limited و super-a و suspended وغيرها) يبدأ بلا تحقق ثنائي: دخول بكلمة المرور فقط،
 * وتظهر له توصية أول دخول غير حاجبة مرة واحدة. التفعيل يبقى قرارًا صريحًا من إعدادات الأمان.
 * TODO(F5): تُستبدل بحالة الحساب القادمة من الـ API.
 */
const ENABLED_SEED: Partial<TwoFactorAccountState> = {
  enabled: true,
  setupCompleted: true,
  recommendationDismissed: true,
  boundAt: SEED_BOUND_AT,
  backupCodesRemaining: 7,
};

export const MOCK_2FA_ACCOUNT_SEEDS: Readonly<Record<string, Partial<TwoFactorAccountState>>> = {
  /** حساب معاينة مفعّل مسبقًا لتجربة مسار التحدّي دون تغيير بقية الحسابات */
  'bound-admin@reemlink.test': ENABLED_SEED,
  /** مدير منصة مفعّل عنده التحقق الثنائي (معاينة PA01-I و PA01-J) */
  'platform-2fa@reemlink.test': ENABLED_SEED,
  /** أدمن قائمة الأدمن الذي حالته «مفعّل» في admins.mock (تُزامَن مع إعادة التعيين من الأدمن) */
  'rana@example.com': ENABLED_SEED,
  'dima@example.com': ENABLED_SEED,
};

const DISABLED_DEFAULT: TwoFactorAccountState = {
  enabled: false,
  setupCompleted: false,
  recommendationDismissed: false,
  boundAt: null,
  backupCodesRemaining: 0,
  backupCodesTotal: BACKUP_CODES_TOTAL,
};

function seed(email: string): TwoFactorAccountState {
  return { ...DISABLED_DEFAULT, ...MOCK_2FA_ACCOUNT_SEEDS[email] };
}

/**
 * سجلات قديمة: الإصدار السابق كان يفعّل كل الحساب مسبقًا بقاعدة البادئة ويحفظ النتيجة عند أول تحديث (مثل إغلاق التوصية).
 * بصمتها الفريدة: enabled مع تاريخ الربط الابتدائي القديم، بينما التفعيل الفعلي يحمل تاريخ اليوم.
 * تُعامَل كأنها غير مضبوطة (معطّلة) إلا إن كان الحساب مفعّلًا صراحةً في MOCK_2FA_ACCOUNT_SEEDS.
 * يُحفظ إغلاق التوصية كما هو، ولا يُمس أي سجل آخر.
 */
function isLegacySeededEnabled(stored: Partial<TwoFactorAccountState>): boolean {
  return stored.enabled === true && stored.boundAt === SEED_BOUND_AT;
}

const memory = new Map<string, TwoFactorAccountState>();

const normalize = (email: string) => email.trim().toLowerCase();

function readAll(): Record<string, TwoFactorAccountState> {
  try {
    const raw = localStorage.getItem(TWO_FACTOR_ACCOUNTS_STORAGE_KEY);
    if (raw) return JSON.parse(raw) as Record<string, TwoFactorAccountState>;
  } catch {
    // التخزين غير متاح أو تالف: نكمل بحالة الذاكرة
  }
  return Object.fromEntries(memory);
}

function writeAll(all: Record<string, TwoFactorAccountState>) {
  memory.clear();
  Object.entries(all).forEach(([key, value]) => memory.set(key, value));
  try {
    localStorage.setItem(TWO_FACTOR_ACCOUNTS_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // نكتفي بالذاكرة
  }
}

export function getTwoFactorAccount(email: string): TwoFactorAccountState {
  const key = normalize(email);
  const base = seed(key);
  const stored = readAll()[key];
  if (!stored) return base;
  if (isLegacySeededEnabled(stored) && !base.enabled) {
    return { ...base, recommendationDismissed: stored.recommendationDismissed ?? base.recommendationDismissed };
  }
  return { ...base, ...stored };
}

export function updateTwoFactorAccount(email: string, patch: Partial<TwoFactorAccountState>): TwoFactorAccountState {
  const key = normalize(email);
  const next = { ...getTwoFactorAccount(key), ...patch };
  writeAll({ ...readAll(), [key]: next });
  return next;
}

const todayIso = () => new Date().toISOString().slice(0, 10);

/** اكتمل الربط: يصير مفعّلًا، وتُغلق التوصية لأن المستخدم اتخذ قراره */
export function markTwoFactorEnabled(email: string): TwoFactorAccountState {
  return updateTwoFactorAccount(email, {
    enabled: true,
    setupCompleted: true,
    recommendationDismissed: true,
    boundAt: todayIso(),
    backupCodesRemaining: BACKUP_CODES_TOTAL,
    backupCodesTotal: BACKUP_CODES_TOTAL,
  });
}

/** تعطيل أو إعادة تعيين من الأدمن: يعود الحساب لدخول بكلمة المرور فقط. لا يُفرض ربط جديد، ولا تُعاد التوصية */
export function markTwoFactorDisabled(email: string): TwoFactorAccountState {
  return updateTwoFactorAccount(email, {
    enabled: false,
    setupCompleted: false,
    boundAt: null,
    backupCodesRemaining: 0,
  });
}

/** تغيير البريد: حالة التحقق الثنائي تنتقل مع الحساب */
export function moveTwoFactorAccount(from: string, to: string) {
  updateTwoFactorAccount(to, getTwoFactorAccount(from));
}

/** يُستخدم في الاختبارات لإعادة حالة المحاكاة */
export function resetTwoFactorAccountsMock() {
  memory.clear();
  try {
    localStorage.removeItem(TWO_FACTOR_ACCOUNTS_STORAGE_KEY);
  } catch {
    // لا شيء
  }
}
