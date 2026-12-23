import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { EmptyState } from '@/ui';
import { AsyncState } from '@/components';
import { env } from '@/configs/env';
import { PATHS, platformCompanyPath } from '@/configs/paths';
import { usePagination } from '@/hooks/usePagination';
import { PlatformButton, PlatformTenantRow } from '@/features/platform';
import { getPlatformCompanies } from '../services/companiesApi.ts';
import { CARD, Metric, PageHeading } from '../components/CompanyUi.tsx';
import { clock, shortDate } from '../components/companyFormat.ts';
import { CompanyPager } from '../components/CompanyPager.tsx';
import type { PlatformCompany } from '../types/companies.types.ts';

const COLUMNS = env.useMocks
  ? ['اسم الشركة', 'معرف الشركة', 'المساهمون', 'الأدمن', 'آخر تحديث', 'الحالة', 'الإجراء']
  : ['اسم الشركة', 'رقم الشركة', 'المساهمون', 'الأدمن', 'آخر تحديث', 'الحالة', 'الإجراء'];
/** مع الـ API الفعلي لا إنشاء شركات، و«التفاصيل» تفتح أدمن الشركة */
const detailsPath = env.useMocks ? platformCompanyPath : () => PATHS.platform.admins;
const CONTROL = 'box-border h-12.5 rounded-[14px] border border-border-control bg-surface px-3.5 text-sm text-text focus:border-primary focus:outline-none';
const NO_COMPANIES: PlatformCompany[] = [];
const STATUS_OPTIONS = { '': 'كل الحالات', active: 'نشطة', suspended: 'موقوفة' } as const;

const countLabel = (n: number) => (n === 1 ? 'شركة واحدة' : n === 2 ? 'شركتان' : n >= 3 && n <= 10 ? `${n} شركات` : `${n} شركة`);

/** PA02 قائمة الشركات، و PA02-A البحث والتصفية */
export function CompaniesPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const preview = env.useMocks ? params.get('preview') : null;
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<keyof typeof STATUS_OPTIONS>('');

  const query = useQuery({
    // تحت مفتاح الأدمن كي يُحدَّث بعد الإيقاف أو قبول دعوة
    queryKey: ['admin', 'admins-invitations', 'companies', preview],
    queryFn: () => getPlatformCompanies(preview),
    enabled: preview !== 'loading',
  });
  const data = query.data;
  const all = data?.companies ?? NO_COMPANIES;
  const q = search.trim().toLowerCase();
  const filtered = all.filter(
    (c) => (!status || c.status === status) && (!q || c.name.toLowerCase().includes(q) || c.slug.toLowerCase().includes(q)),
  );
  const { page, lastPage, total, pageItems, setPage } = usePagination(filtered, { initialPerPage: 16 });
  const isLoading = preview === 'loading' || query.isLoading;
  const today = data?.generatedAt.slice(0, 10);
  const when = (iso: string) => `${iso.startsWith(today ?? '-') ? 'اليوم' : shortDate(iso)} ${clock(iso)}`;

  return (
    <>
      <PageHeading
        title="إدارة الشركات"
        subtitle="عرض الشركات وحالتها ومتابعة بياناتها الإدارية."
        action={env.useMocks ? <PlatformButton variant="primary" className="w-41.5" onClick={() => navigate(PATHS.platform.newCompany)}>+ إضافة شركة</PlatformButton> : undefined}
      />
      <AsyncState
        isLoading={isLoading}
        isError={query.isError}
        isEmpty={!isLoading && !query.isError && all.length === 0}
        empty={{ title: 'لا توجد شركات بعد', description: 'أضف أول شركة لتظهر هنا.' }}
        onRetry={() => query.refetch()}
      >
        {data && (
          <>
            <div className="grid gap-5 sm:grid-cols-3">
              <Metric label="إجمالي الشركات" value={data.totalCompanies} hint={`آخر تحديث اليوم، ${clock(data.generatedAt)}`} />
              <Metric label="الشركات النشطة" value={data.activeCompanies} hint="متاحة للاستخدام" tone="success" />
              <Metric label="الشركات الموقوفة" value={data.suspendedCompanies} hint="تحتاج إلى مراجعة الحالة" tone="danger" />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <input
                type="search"
                aria-label="البحث في الشركات"
                placeholder="بحث باسم الشركة أو معرفها"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                className={`${CONTROL} min-w-0 flex-[1_1_260px]`}
              />
              <span className="relative w-50">
                <select aria-label="حالة الشركة" value={status} onChange={(e) => { setStatus(e.target.value as keyof typeof STATUS_OPTIONS); setPage(1); }} className={`${CONTROL} w-full cursor-pointer appearance-none`}>
                  {Object.entries(STATUS_OPTIONS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
                {/* السهم ملاصق للنص كما في التصميم: نسخة مخفية من الخيار تحدد موضعه */}
                <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 start-3.5 flex items-center gap-2 text-sm">
                  <span className="invisible">{STATUS_OPTIONS[status]}</span>
                  <ChevronDown size={14} />
                </span>
              </span>
              <span className="w-25 text-end text-sm text-text-muted" role="status">{countLabel(total)}</span>
            </div>

            {total === 0 ? (
              <div className={`${CARD} p-6`}>
                <EmptyState title="لا توجد نتائج" description="غيّر كلمة البحث أو حالة التصفية." />
              </div>
            ) : (
              <div className={`${CARD} overflow-x-auto`}>
                <div role="table" aria-label="الشركات">
                  <div role="row" className="grid h-12 min-w-[820px] grid-cols-[2fr_1.66fr_0.94fr_0.94fr_1fr_1.16fr_1fr] items-center gap-2.5 bg-surface-2 px-4 text-[13px] font-semibold text-text-muted">
                    {COLUMNS.map((label, i) => (
                      <span key={label} role="columnheader" className={i < 2 ? 'text-start' : 'text-center'}>{label}</span>
                    ))}
                  </div>
                  <div role="rowgroup" className="divide-y divide-border">
                    {pageItems.map((c) => (
                      <PlatformTenantRow
                        key={c.id}
                        name={c.name}
                        slug={c.slug}
                        shareholders={String(c.shareholdersCount ?? '—')}
                        admins={String(c.adminsCount ?? '—')}
                        updated={c.updatedAt ? when(c.updatedAt) : '—'}
                        active={c.status === 'active'}
                        onDetails={() => navigate(detailsPath(c.id))}
                      />
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border p-3">
                  <span className="text-sm text-text-muted">
                    {lastPage > 1 ? `الصفحة ${page} من ${lastPage} • ${countLabel(total)}` : `عرض ${countLabel(total)}`}
                  </span>
                  <CompanyPager page={page} lastPage={lastPage} onChange={setPage} />
                </div>
              </div>
            )}
          </>
        )}
      </AsyncState>
    </>
  );
}
