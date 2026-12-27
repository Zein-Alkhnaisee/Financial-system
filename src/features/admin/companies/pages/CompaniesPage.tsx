import { useMemo, useState, type CSSProperties } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, Search } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { EmptyState, Pagination, Skeleton } from '@/ui';
import { AsyncState } from '@/components';
import { env } from '@/configs/env';
import { PATHS, platformCompanyPath } from '@/configs/paths';
import { usePagination } from '@/hooks/usePagination';
import { BankCard, PlatformButton, PlatformPage, Segments, Tile } from '@/features/platform';
import { getPlatformCompanies } from '../services/companiesApi.ts';
import { CompanyName, CompanyStatus, HEAD, ROW, RowAction, awaitsSuperAdmin, cardState } from '../components/CompanyUi.tsx';
import { CompanyStats } from '../components/CompanyStats.tsx';
import { GrowthTile } from '../components/GrowthTile.tsx';
import { RecentCompanies } from '../components/RecentCompanies.tsx';
import { clock, shortDate } from '../components/companyFormat.ts';
import type { PlatformCompany, PlatformCompanyStatus } from '../types/companies.types.ts';

const COLUMNS = ['الشركة', 'المساهمون', 'الأدمن', 'آخر تحديث', 'الحالة', 'الإجراء'];
/** بطاقة تحت 700px من عرض الحاوية، وصف جدول فوقها، ومن 940px يظهر شريط المساهمين */
const GRID = '@min-[700px]:grid-cols-[minmax(0,1fr)_80px_54px_104px_104px_78px] @min-[700px]:gap-x-3 @min-[940px]:grid-cols-[minmax(0,1.4fr)_minmax(190px,1fr)_minmax(70px,0.5fr)_minmax(130px,0.7fr)_minmax(130px,0.7fr)_84px] @min-[940px]:gap-x-4 px-5 min-[640px]:px-7';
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
  const { page, perPage, lastPage, total, pageItems, setPage, setPerPage } = usePagination(filtered);
  const isLoading = preview === 'loading' || query.isLoading;
  const today = data?.generatedAt.slice(0, 10);
  const mostShareholders = Math.max(1, ...all.map((c) => c.shareholdersCount ?? 0));
  // رمز الشركة يكبر من مكانه في القائمة إلى بطاقتها في صفحتها
  const open = (id: string, from: HTMLElement) => {
    const card = (from.querySelector('.rl-company-mark') ?? from.closest('[role="row"]')?.querySelector('.rl-company-mark')) as HTMLElement | null | undefined;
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
          <PlatformButton variant="primary" onClick={() => navigate(PATHS.platform.newCompany)}><Plus size={18} aria-hidden="true" className="-mx-1" />إضافة شركة</PlatformButton>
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
            <CompanyStats createdAt={all.map((c) => c.createdAt)} generatedAt={data.generatedAt} active={data.activeCompanies} suspended={data.suspendedCompanies} />
            <div style={{ '--from': '200ms' } as CSSProperties} className="rl-stage grid gap-4 min-[1024px]:grid-cols-[minmax(0,1fr)_300px] min-[1280px]:grid-cols-[minmax(0,1fr)_372px] min-[1280px]:gap-5">
              <GrowthTile createdAt={all.map((c) => c.createdAt)} generatedAt={data.generatedAt} />
              <RecentCompanies companies={all} onOpen={open} />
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
                    className="box-border h-11.5 w-full rounded-sm border border-border-control bg-surface ps-11 pe-4 text-[15px] text-text transition-[border-color,box-shadow] focus:border-primary focus:shadow-[0_0_0_4px_rgb(37_99_235/0.12)] focus:outline-none"
                  />
                </label>
                <Segments label="حالة الشركة" value={status} options={STATUS_OPTIONS} onChange={(next) => { setStatus(next); setPage(1); }} />
              </div>

              {total === 0 ? (
                <EmptyState title="لا توجد نتائج" description="غيّر كلمة البحث أو حالة التصفية." />
              ) : (
                <div role="table" aria-label="الشركات">
                  <div role="row" className={`hidden h-13 items-center ${HEAD} @min-[700px]:grid ${GRID}`}>
                    {COLUMNS.map((label) => <span key={label} role="columnheader" className={label === 'الحالة' ? 'text-center' : undefined}>{label}</span>)}
                  </div>
                  <div role="rowgroup" className="border-t border-border">
                    {pageItems.map((c, i) => (
                      <div key={c.id} role="row" style={{ '--i': Math.min(i, 9) } as CSSProperties} className={`rl-row-in grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-3 border-t border-(--row-line) py-3.5 first:border-t-0 even:bg-(--row-stripe) ${ROW} ${GRID}`}>
                        <span role="cell" className="min-w-0"><CompanyName name={c.name} slug={c.slug} state={cardState(c)} /></span>
                        <span role="cell" className={`order-3 flex items-center gap-3 ${CELL}`}>
                          <span className="text-text-muted @min-[700px]:hidden">المساهمون</span>
                          <span className="font-semibold tabular-nums text-heading @min-[700px]:w-10">{c.shareholdersCount ?? '—'}</span>
                          <span aria-hidden="true" className="hidden h-1.5 max-w-40 flex-1 overflow-hidden rounded-full bg-primary-soft @min-[940px]:block">
                            <span className="rl-bar block h-full rounded-full bg-primary" style={{ width: `${((c.shareholdersCount ?? 0) / mostShareholders) * 100}%` }} />
                          </span>
                        </span>
                        <span role="cell" className={`order-4 justify-self-end @min-[700px]:justify-self-start ${CELL}`}>
                          <span className="text-text-muted @min-[700px]:hidden">الأدمن </span><span className="font-semibold tabular-nums text-heading">{c.adminsCount ?? '—'}</span>
                        </span>
                        <span role="cell" className={`order-5 text-heading ${CELL}`}>
                          {c.updatedAt ? <>{c.updatedAt.startsWith(today ?? '-') ? 'اليوم' : shortDate(c.updatedAt)} <bdi dir="ltr" className="tabular-nums">{clock(c.updatedAt)}</bdi></> : '—'}
                        </span>
                        <span role="cell" className="order-2 @min-[700px]:order-none">
                          <CompanyStatus status={c.status} cell note={awaitsSuperAdmin(c) ? 'بانتظار السوبر أدمن' : undefined} />
                        </span>
                        <span role="cell" className="order-6 justify-self-end @min-[700px]:order-none @min-[700px]:justify-self-start"><RowAction label={`عرض تفاصيل ${c.name}`} onClick={(e) => open(c.id, e.currentTarget)}>التفاصيل</RowAction></span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {total > 0 && <Pagination embedded className="min-[640px]:px-7!" page={page} lastPage={lastPage} perPage={perPage} total={total} onChange={setPage} pageSizeOptions={[10, 20, 50]} onPerPageChange={setPerPage} />}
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
      <Skeleton height={102} radius={24} />
      <div className="grid gap-4 min-[1024px]:grid-cols-[minmax(0,1fr)_300px] min-[1280px]:grid-cols-[minmax(0,1fr)_372px] min-[1280px]:gap-5">
        <Skeleton height={232} radius={24} />
        <Skeleton height={232} radius={24} />
      </div>
      <Skeleton height={320} radius={24} />
    </div>
  );
}
