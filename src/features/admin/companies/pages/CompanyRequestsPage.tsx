import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AsyncState } from '@/components';
import { PATHS, platformCompanyRequestPath } from '@/configs/paths';
import { PlatformButton, PlatformPage, Segments, Tile } from '@/features/platform';
import { CompanyPager } from '../components/CompanyPager.tsx';
import { CompanyRequestStatus, requestCard } from '../components/CompanyRequestStatus.tsx';
import { CompanyName, ROW, RowAction } from '../components/CompanyUi.tsx';
import { REQUEST_STATUS_LABELS, clock, shortDate } from '../components/companyFormat.ts';
import { POLL_MS, getCompanyRequests, isRunning } from '../services/provisioningApi.ts';
import type { CompanyRequestStatus as Status } from '../types/companies.types.ts';

const COLUMNS = ['الشركة', 'رقم الطلب', 'البريد الإلكتروني', 'تاريخ الطلب', 'الحالة', 'الإجراء'];
/** بطاقة تحت 860px من عرض الحاوية، وصف جدول فوقها */
const GRID = '@min-[860px]:grid-cols-[minmax(0,1.1fr)_80px_minmax(0,1.1fr)_150px_120px_84px] @min-[860px]:gap-x-4 px-5 min-[640px]:px-7';
const FILTERS: ReadonlyArray<readonly [Status | '', string]> = [
  ['', 'كل الحالات'],
  ...(['queued', 'provisioning', 'failed', 'completed', 'cancelled'] as const).map((status) => [status, REQUEST_STATUS_LABELS[status]] as const),
];

const countLabel = (n: number) => (n === 1 ? 'طلب واحد' : n === 2 ? 'طلبان' : n % 100 >= 3 && n % 100 <= 10 ? `${n} طلبات` : `${n} طلبًا`);

/** PA10: طلبات إنشاء الشركات بحالاتها */
export function CompanyRequestsPage() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<Status | ''>('');
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ['platform', 'requests', status, page],
    queryFn: () => getCompanyRequests(status, page),
    placeholderData: keepPreviousData,
    refetchInterval: (q) => (q.state.data?.requests.some((r) => isRunning(r.status)) ? POLL_MS * 2 : false),
  });
  const data = query.data;

  return (
    <PlatformPage
      crumbs={[{ label: 'طلبات إنشاء الشركات' }]}
      title="طلبات إنشاء الشركات"
      subtitle="متابعة الطلبات حسب حالة التنفيذ، مرتبة بالأحدث."
      actions={<PlatformButton variant="primary" onClick={() => navigate(PATHS.platform.newCompany)}><Plus size={18} aria-hidden="true" />إضافة شركة</PlatformButton>}
    >
      <Tile className="@container p-0!">
        <div className="px-5 pt-5 pb-4 min-[640px]:px-7 min-[640px]:pt-6">
          <Segments label="حالة الطلب" value={status} options={FILTERS} onChange={(next) => { setStatus(next); setPage(1); }} />
        </div>
        <div className={query.isLoading || query.isError ? 'px-5 pb-6 min-[640px]:px-7' : undefined}>
          <AsyncState
            isLoading={query.isLoading}
            isError={query.isError && !data}
            isEmpty={data?.total === 0}
            empty={{ title: 'لا توجد طلبات', description: status ? 'لا توجد طلبات بهذه الحالة.' : 'تظهر هنا طلبات إنشاء الشركات.' }}
            onRetry={() => query.refetch()}
          >
            {data && (
              <>
                <div role="table" aria-label="طلبات إنشاء الشركات">
                  <div role="row" className={`hidden h-11 items-center text-[13px] text-text-muted @min-[860px]:grid ${GRID}`}>
                    {COLUMNS.map((c) => <span key={c} role="columnheader">{c}</span>)}
                  </div>
                  <div role="rowgroup" className="divide-y divide-border border-y border-border">
                    {data.requests.map((r) => (
                      <div key={r.id} role="row" className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2.5 py-3.5 text-[15px] ${ROW} ${GRID}`}>
                        <span role="cell" className="min-w-0"><CompanyName name={r.name} slug={r.slug} state={requestCard(r).state} /></span>
                        <span role="cell" className="order-5 text-sm text-text-muted @min-[860px]:order-none @min-[860px]:text-[15px] @min-[860px]:font-semibold @min-[860px]:text-heading"><span className="@min-[860px]:hidden">رقم الطلب </span><bdi dir="ltr">{r.id}</bdi></span>
                        <span role="cell" className="order-3 col-span-2 min-w-0 truncate text-sm @min-[480px]:col-span-1 @min-[860px]:order-none @min-[860px]:text-[15px]"><bdi dir="ltr">{r.superAdminEmail}</bdi></span>
                        <span role="cell" className="order-4 col-span-2 text-sm tabular-nums text-text-muted @min-[480px]:col-span-1 @min-[480px]:justify-self-end @min-[860px]:order-none @min-[860px]:justify-self-start"><bdi dir="ltr">{shortDate(r.createdAt)} {clock(r.createdAt)}</bdi></span>
                        <span role="cell" className="order-2 justify-self-end @min-[860px]:order-none @min-[860px]:justify-self-start"><CompanyRequestStatus status={r.status} /></span>
                        <span role="cell" className="order-6 justify-self-end @min-[860px]:order-none @min-[860px]:justify-self-start"><RowAction label={`تفاصيل طلب ${r.name}`} onClick={() => navigate(platformCompanyRequestPath(r.id))}>التفاصيل</RowAction></span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex min-h-16 flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm text-text-muted min-[640px]:px-7">
                  <span>الصفحة {page} من {data.lastPage} • {countLabel(data.total)}</span>
                  {data.lastPage > 1 && <CompanyPager page={page} lastPage={data.lastPage} onChange={setPage} />}
                </div>
              </>
            )}
          </AsyncState>
        </div>
      </Tile>
    </PlatformPage>
  );
}
