import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { AsyncState } from '@/components';
import { PATHS, platformCompanyRequestPath } from '@/configs/paths';
import { useHeaderMeta } from '@/layouts/DashboardLayout/HeaderActionsContext.tsx';
import { PlatformButton } from '@/features/platform';
import { CompanyPager } from '../components/CompanyPager.tsx';
import { CompanyRequestStatus } from '../components/CompanyRequestStatus.tsx';
import { CARD, PageHeading } from '../components/CompanyUi.tsx';
import { REQUEST_STATUS_LABELS, clock, shortDate } from '../components/companyFormat.ts';
import { POLL_MS, getCompanyRequests, isRunning } from '../services/provisioningApi.ts';
import type { CompanyRequestStatus as Status } from '../types/companies.types.ts';

const COLUMNS = ['الشركة', 'رقم الطلب', 'البريد الإلكتروني', 'تاريخ الطلب', 'الحالة', 'الإجراء'];
/** بطاقة من عمودين تحت 860px من عرض الحاوية، وصف جدول فوقها */
const ROW = 'grid items-center gap-x-4 gap-y-2 px-4 @min-[860px]:grid-cols-[minmax(0,1.2fr)_76px_minmax(0,1.5fr)_136px_136px_104px]';
const FILTERS: Array<Status | ''> = ['', 'queued', 'provisioning', 'failed', 'completed', 'cancelled'];

const countLabel = (n: number) => (n === 1 ? 'طلب واحد' : n === 2 ? 'طلبان' : n % 100 >= 3 && n % 100 <= 10 ? `${n} طلبات` : `${n} طلبًا`);

/** PA10: طلبات إنشاء الشركات بحالاتها */
export function CompanyRequestsPage() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<Status | ''>('');
  const [page, setPage] = useState(1);
  useHeaderMeta({ title: 'طلبات إنشاء الشركات', breadcrumb: [{ label: 'طلبات إنشاء الشركات' }] });
  const query = useQuery({
    queryKey: ['platform', 'requests', status, page],
    queryFn: () => getCompanyRequests(status, page),
    placeholderData: keepPreviousData,
    refetchInterval: (q) => (q.state.data?.requests.some((r) => isRunning(r.status)) ? POLL_MS * 2 : false),
  });
  const data = query.data;

  return (
    <>
      <PageHeading
        title="طلبات إنشاء الشركات"
        subtitle="متابعة الطلبات حسب حالة التنفيذ، مرتبة بالأحدث."
        action={<PlatformButton variant="primary" className="w-41" onClick={() => navigate(PATHS.platform.newCompany)}>+ إضافة شركة</PlatformButton>}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
      <select
        aria-label="حالة الطلب"
        value={status}
        onChange={(e) => { setStatus(e.target.value as Status | ''); setPage(1); }}
        className="box-border h-12.5 w-full cursor-pointer rounded-[14px] border border-border-control bg-surface px-3.5 text-sm text-text focus:border-primary focus:outline-none min-[640px]:w-57.5"
      >
        {FILTERS.map((value) => <option key={value} value={value}>{value ? REQUEST_STATUS_LABELS[value] : 'كل الحالات'}</option>)}
      </select>
      {data && data.total > 0 && <span className="text-sm text-text-muted">{countLabel(data.total)}</span>}
      </div>
      <AsyncState
        isLoading={query.isLoading}
        isError={query.isError && !data}
        isEmpty={data?.total === 0}
        empty={{ title: 'لا توجد طلبات', description: status ? 'لا توجد طلبات بهذه الحالة.' : 'تظهر هنا طلبات إنشاء الشركات.' }}
        onRetry={() => query.refetch()}
      >
        {data && (
          <div className={`${CARD} @container overflow-hidden`}>
            <div role="table" aria-label="طلبات إنشاء الشركات">
              <div role="row" className={`${ROW} hidden h-12 bg-surface-2 text-[13px] font-semibold text-text-muted @min-[860px]:grid`}>
                {COLUMNS.map((c) => <span key={c} role="columnheader">{c}</span>)}
              </div>
              <div role="rowgroup" className="divide-y divide-border">
                {data.requests.map((r) => (
                  <div key={r.id} role="row" className={`${ROW} grid-cols-2 py-3.5 text-sm`}>
                    <span role="cell" className="truncate font-semibold">{r.name}</span>
                    <span role="cell" className="justify-self-end text-text-muted @min-[860px]:justify-self-start @min-[860px]:text-text"><bdi dir="ltr">{r.id}</bdi></span>
                    <span role="cell" className="col-span-2 truncate @min-[860px]:col-span-1"><bdi dir="ltr">{r.superAdminEmail}</bdi></span>
                    <span role="cell" className="tabular-nums"><bdi dir="ltr">{shortDate(r.createdAt)} · {clock(r.createdAt)}</bdi></span>
                    <span role="cell" className="justify-self-end @min-[860px]:justify-self-start"><CompanyRequestStatus status={r.status} /></span>
                    <span role="cell" className="col-span-2 @min-[860px]:col-span-1">
                      <PlatformButton variant="secondary" aria-label={`تفاصيل طلب ${r.name}`} className="w-full" onClick={() => navigate(platformCompanyRequestPath(r.id))}>التفاصيل</PlatformButton>
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 text-[13px] text-text-muted">
              <span>الصفحة {page} من {data.lastPage} • {countLabel(data.total)}</span>
              {data.lastPage > 1 && <CompanyPager page={page} lastPage={data.lastPage} onChange={setPage} />}
            </div>
          </div>
        )}
      </AsyncState>
    </>
  );
}
