import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, Search } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { EmptyState, Skeleton } from '@/ui';
import { AsyncState } from '@/components';
import { env } from '@/configs/env';
import { PATHS, platformCompanyPath } from '@/configs/paths';
import { usePagination } from '@/hooks/usePagination';
import { BankCard, Figure, PlatformButton, PlatformPage, Segments, Tile } from '@/features/platform';
import { getPlatformCompanies } from '../services/companiesApi.ts';
import { CompanyPager } from '../components/CompanyPager.tsx';
import { CompanyName, CompanyStatus, ROW, RowAction, awaitsSuperAdmin, cardState } from '../components/CompanyUi.tsx';
import { GrowthTile } from '../components/GrowthTile.tsx';
import { RecentCompanies } from '../components/RecentCompanies.tsx';
import { clock, companyCount, shortDate } from '../components/companyFormat.ts';
import type { PlatformCompany, PlatformCompanyStatus } from '../types/companies.types.ts';

const COLUMNS = ['الشركة', 'المساهمون', 'الأدمن', 'آخر تحديث', 'الحالة', 'الإجراء'];
/** بطاقة تحت 700px من عرض الحاوية، وصف جدول فوقها، ومن 940px يظهر شريط المساهمين */
const GRID = '@min-[700px]:grid-cols-[minmax(0,1fr)_76px_52px_100px_108px_76px] @min-[700px]:gap-x-3 @min-[940px]:grid-cols-[minmax(0,1.4fr)_minmax(190px,1fr)_minmax(70px,0.5fr)_minmax(130px,0.7fr)_minmax(130px,0.7fr)_84px] @min-[940px]:gap-x-4 px-5 min-[640px]:px-7';
const CELL = 'text-sm @min-[700px]:order-none @min-[700px]:text-[15px]';
const NO_COMPANIES: PlatformCompany[] = [];
const STATUS_OPTIONS = [['', 'كل الحالات'], ['active', 'نشطة'], ['suspended', 'موقوفة']] as const;

/** شركات المنصة: النمو والحالة، ثم القائمة مع البحث والتصفية (PA02، PA02-A) */
export function CompaniesPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const preview = env.useMocks ? params.get('preview') : null;
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<PlatformCompanyStatus | ''>('');

  const query = useQuery({
    queryKey: ['platform', 'companies', preview],
    queryFn: () => getPlatformCompanies(preview),
    enabled: preview !== 'loading',
  });
  const data = query.data;
  const all = data?.companies ?? NO_COMPANIES;
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return all.filter((c) => (!status || c.status === status) && (!q || c.name.toLowerCase().includes(q) || c.slug.toLowerCase().includes(q)));
  }, [all, search, status]);
  const { page, lastPage, total, pageItems, setPage } = usePagination(filtered, { initialPerPage: 16 });
  const isLoading = preview === 'loading' || query.isLoading;
  const today = data?.generatedAt.slice(0, 10);
  const mostShareholders = Math.max(1, ...all.map((c) => c.shareholdersCount ?? 0));
  // بطاقة الشركة نفسها تكبر من مكانها في القائمة إلى صفحتها
  const open = (id: string, from: HTMLElement) => {
    const card = from.matches('.rl-bank-card') ? from : from.closest('[role="row"]')?.querySelector<HTMLElement>('.rl-bank-card');
    card?.style.setProperty('view-transition-name', 'company-card');
    navigate(platformCompanyPath(id), { viewTransition: true });
  };

  return (
    <PlatformPage
      crumbs={[{ label: 'الشركات' }]}
      title="إدارة الشركات"
      subtitle="عرض الشركات وحالتها ومتابعة بياناتها الإدارية."
      actions={
        <>
          <PlatformButton variant="secondary" onClick={() => navigate(PATHS.platform.companyRequests)}>طلبات إنشاء الشركات</PlatformButton>
          <PlatformButton variant="primary" onClick={() => navigate(PATHS.platform.newCompany)}><Plus size={18} aria-hidden="true" />إضافة شركة</PlatformButton>
        </>
      }
    >
      <AsyncState
        isLoading={isLoading}
        isError={query.isError}
        isEmpty={!isLoading && !query.isError && all.length === 0}
        empty={{
          icon: <div className="mb-4 w-72 max-w-full text-start"><BankCard state="blank" title="اسم الشركة" code="company-name" /></div>,
          title: 'لا توجد شركات بعد',
          description: 'أضف أول شركة لتظهر هنا.',
        }}
        onRetry={() => query.refetch()}
        loadingFallback={<Loading />}
      >
        {data && (
          <>
            <div className="grid gap-4 min-[1024px]:grid-cols-[minmax(0,1fr)_300px] min-[1280px]:grid-cols-[minmax(0,1fr)_372px] min-[1280px]:gap-5">
              <GrowthTile createdAt={all.map((c) => c.createdAt)} generatedAt={data.generatedAt} />
              <div className="grid min-w-0 gap-4 min-[720px]:grid-cols-2 min-[1024px]:flex min-[1024px]:flex-col min-[1280px]:gap-5">
                <Tile className="min-[640px]:p-6!">
                  <dl aria-label="حالة الشركات" className="m-0 grid grid-cols-2 gap-4">
                    <Figure label="الشركات النشطة" value={data.activeCompanies} hint="متاحة للاستخدام" />
                    <Figure label="الشركات الموقوفة" value={data.suspendedCompanies} hint="تحتاج إلى مراجعة الحالة" />
                  </dl>
                  <div aria-hidden="true" className="mt-4 flex h-2 gap-0.5">
                    {data.activeCompanies > 0 && <span className="rounded-full bg-primary" style={{ flexGrow: data.activeCompanies }} />}
                    {data.suspendedCompanies > 0 && <span className="min-w-2 rounded-full bg-danger" style={{ flexGrow: data.suspendedCompanies }} />}
                  </div>
                </Tile>
                <RecentCompanies companies={all} onOpen={open} />
              </div>
            </div>

            <Tile className="@container p-0!">
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 px-5 pt-5 pb-4 min-[640px]:px-7 min-[640px]:pt-6">
                <label className="relative min-w-0 flex-[1_1_260px] min-[640px]:max-w-100">
                  <Search size={18} aria-hidden="true" className="absolute inset-y-0 start-4 my-auto text-text-muted" />
                  <input
                    type="search"
                    aria-label="البحث في الشركات"
                    placeholder="بحث باسم الشركة أو معرفها"
                    value={search}
                    onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                    className="box-border h-11.5 w-full rounded-sm border border-border-control bg-surface ps-11 pe-4 text-[15px] text-text transition-colors focus:border-primary focus:outline-none"
                  />
                </label>
                <Segments label="حالة الشركة" value={status} options={STATUS_OPTIONS} onChange={(next) => { setStatus(next); setPage(1); }} />
              </div>

              {total === 0 ? (
                <EmptyState title="لا توجد نتائج" description="غيّر كلمة البحث أو حالة التصفية." />
              ) : (
                <div role="table" aria-label="الشركات">
                  <div role="row" className={`hidden h-11 items-center text-[13px] text-text-muted @min-[700px]:grid ${GRID}`}>
                    {COLUMNS.map((label) => <span key={label} role="columnheader">{label}</span>)}
                  </div>
                  <div role="rowgroup" className="divide-y divide-border border-y border-border">
                    {pageItems.map((c) => (
                      <div key={c.id} role="row" className={`grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-3 py-3.5 ${ROW} ${GRID}`}>
                        <span role="cell" className="min-w-0"><CompanyName name={c.name} slug={c.slug} state={cardState(c)} /></span>
                        <span role="cell" className={`order-3 flex items-center gap-3 ${CELL}`}>
                          <span className="text-text-muted @min-[700px]:hidden">المساهمون</span>
                          <span className="font-semibold tabular-nums text-heading @min-[700px]:w-10">{c.shareholdersCount ?? '—'}</span>
                          <span aria-hidden="true" className="hidden h-1.5 max-w-40 flex-1 overflow-hidden rounded-full bg-primary-soft @min-[940px]:block">
                            <span className="block h-full rounded-full bg-primary" style={{ width: `${((c.shareholdersCount ?? 0) / mostShareholders) * 100}%` }} />
                          </span>
                        </span>
                        <span role="cell" className={`order-4 justify-self-end @min-[700px]:justify-self-start ${CELL}`}>
                          <span className="text-text-muted @min-[700px]:hidden">الأدمن </span><span className="font-semibold tabular-nums text-heading">{c.adminsCount ?? '—'}</span>
                        </span>
                        <span role="cell" className={`order-5 text-text-muted ${CELL}`}>
                          {c.updatedAt ? <>{c.updatedAt.startsWith(today ?? '-') ? 'اليوم' : shortDate(c.updatedAt)} <bdi dir="ltr" className="tabular-nums">{clock(c.updatedAt)}</bdi></> : '—'}
                        </span>
                        <span role="cell" className="order-2 flex flex-col items-end @min-[700px]:order-none @min-[700px]:items-start">
                          <CompanyStatus status={c.status} />
                          {awaitsSuperAdmin(c) && <span className="text-xs text-warning">بانتظار السوبر أدمن</span>}
                        </span>
                        <span role="cell" className="order-6 justify-self-end @min-[700px]:order-none @min-[700px]:justify-self-start"><RowAction label={`عرض تفاصيل ${c.name}`} onClick={(e) => open(c.id, e.currentTarget)}>التفاصيل</RowAction></span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <div className="flex min-h-16 flex-wrap items-center justify-between gap-3 px-5 py-3 min-[640px]:px-7">
                <span role="status" className="text-sm text-text-muted">{lastPage > 1 ? `الصفحة ${page} من ${lastPage} • ${companyCount(total)}` : total > 0 && `عرض ${companyCount(total)}`}</span>
                {lastPage > 1 && <CompanyPager page={page} lastPage={lastPage} onChange={setPage} />}
              </div>
            </Tile>
          </>
        )}
      </AsyncState>
    </PlatformPage>
  );
}

function Loading() {
  return (
    <div aria-busy="true" className="flex flex-col gap-4 min-[1280px]:gap-5">
      <div className="grid gap-4 min-[1024px]:grid-cols-[minmax(0,1fr)_300px] min-[1280px]:grid-cols-[minmax(0,1fr)_372px] min-[1280px]:gap-5">
        <Skeleton height={400} radius={24} />
        <Skeleton height={400} radius={24} />
      </div>
      <Skeleton height={320} radius={24} />
    </div>
  );
}
