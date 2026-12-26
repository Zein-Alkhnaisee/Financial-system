import type { CompanyStatusEvent, PlatformCompany } from '../types/companies.types.ts';

const created = (at: string): CompanyStatusEvent => ({ action: 'created', statusAfter: 'active', at, actor: 'مدير المنصة', reason: 'تهيئة الشركة بنجاح.' });

/** تواريخ بين منتصف 2025 وديسمبر 2026 بوتيرة تتزايد، ليظهر منحنى النمو كما في منصة حية */
const createdAtFor = (id: number) => new Date(Date.UTC(2025, 5, 2, 10) + Math.sqrt((id - 7) / 58) * 555 * 86_400_000).toISOString().slice(0, 16);

function company(id: number, name: string, slug: string, patch: Partial<PlatformCompany> = {}): PlatformCompany {
  const createdAt = patch.createdAt ?? createdAtFor(id);
  return {
    id: `cmp-${id}`,
    name,
    slug,
    superAdminName: 'سامر خليل',
    superAdminEmail: `super@${slug}.example`,
    shareholdersCount: 40 + ((id * 17) % 180),
    adminsCount: 1 + (id % 5),
    updatedAt: '2026-12-23T09:40',
    status: 'active',
    history: [created(createdAt)],
    ...patch,
    createdAt,
  };
}

const SUSPEND: CompanyStatusEvent = { action: 'suspended', statusAfter: 'suspended', at: '2026-12-23T09:15', actor: 'مدير المنصة', reason: 'طلب رسمي من ممثل الشركة المخول.' };

const NAMED: PlatformCompany[] = [
  company(1, 'شركة الأمان', 'al-aman', {
    superAdminEmail: 'super-a@reemlink.test',
    shareholdersCount: 245,
    adminsCount: 4,
    createdAt: '2026-11-21T10:00',
    history: [
      { action: 'reactivated', statusAfter: 'active', at: '2026-12-18T11:10', actor: 'مدير المنصة', reason: 'تم التحقق من مبررات إعادة التفعيل.' },
      { action: 'suspended', statusAfter: 'suspended', at: '2026-12-17T08:40', actor: 'مدير المنصة', reason: 'طلب رسمي من ممثل الشركة.' },
      created('2026-11-21T10:00'),
    ],
  }),
  company(2, 'شركة النور', 'al-noor', { createdAt: '2026-03-15T10:00', shareholdersCount: 182, adminsCount: 3, updatedAt: '2026-12-23T09:38' }),
  company(3, 'شركة الأفق', 'al-ofuq', { createdAt: '2026-04-20T10:00', status: 'suspended', shareholdersCount: 96, adminsCount: 2, updatedAt: '2026-12-23T09:30', history: [SUSPEND, created('2026-04-20T10:00')] }),
  company(4, 'شركة الاتحاد', 'al-ittihad', { createdAt: '2025-05-12T10:00', shareholdersCount: 380, adminsCount: 5, updatedAt: '2026-12-23T09:41' }),
  company(5, 'شركة المستقبل', 'al-mostaqbal', { createdAt: '2026-12-22T10:00', shareholdersCount: 126, adminsCount: 2, updatedAt: '2026-12-23T09:25' }),
  company(6, 'شركة الإحسان', 'al-ihsan', { createdAt: '2026-12-17T10:00', shareholdersCount: 54, adminsCount: 2, updatedAt: '2026-12-23T09:35' }),
  company(7, 'شركة الرواد', 'al-rowad', { createdAt: '2026-12-05T10:00', superAdminName: 'أحمد حسن', superAdminEmail: 'admin@al-rowad.example', shareholdersCount: 0, adminsCount: 0, updatedAt: '2026-12-23T09:37' }),
];

const PREFIXES = ['البركة', 'الريان', 'الواحة', 'المنارة', 'السنابل', 'الجسور', 'الإتقان', 'المدار', 'الرواسي', 'النخبة', 'الصفوة', 'البيان', 'الفنار'];

/** 64 شركة كما في التصميم: 60 نشطة و4 موقوفة */
export const MOCK_COMPANIES: PlatformCompany[] = [
  ...NAMED,
  ...Array.from({ length: 57 }, (_, i) => {
    const id = i + 8;
    const suspended = i % 19 === 17;
    return company(id, `شركة ${PREFIXES[i % PREFIXES.length]} ${Math.floor(i / PREFIXES.length) + 1}`, `company-${id}`, suspended ? { status: 'suspended', history: [SUSPEND, created(createdAtFor(id))] } : {});
  }),
];
