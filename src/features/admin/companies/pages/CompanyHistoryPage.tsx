import { useNavigate } from 'react-router-dom';
import { EmptyState } from '@/ui';
import { AsyncState } from '@/components';
import { PATHS, platformCompanyPath } from '@/configs/paths';
import { useHeaderMeta } from '@/layouts/DashboardLayout/HeaderActionsContext.tsx';
import { PlatformButton } from '@/features/platform';
import { CARD, CompanyStatus, PageHeading } from '../components/CompanyUi.tsx';
import { ACTION_LABELS, clock, shortDate } from '../components/companyFormat.ts';
import { useCompany } from '../components/useCompany.ts';

const COLUMNS = ['الإجراء', 'التاريخ', 'المنفّذ', 'الحالة بعد الإجراء', 'السبب'];
/** بطاقة من عمودين تحت 700px من عرض الحاوية، وصف جدول فوقها */
const ROW = 'grid items-center gap-x-4 gap-y-2 @min-[700px]:grid-cols-[110px_130px_minmax(0,1fr)_110px_minmax(0,2fr)] @min-[700px]:px-5';
const WIDE_CELL = 'col-span-2 @min-[700px]:col-span-1';

/** PA06 / PA06-A: عمليات الإيقاف وإعادة التفعيل (الإنشاء لا يظهر إلا في ملخص التفاصيل) */
export function CompanyHistoryPage() {
  const navigate = useNavigate();
  const query = useCompany();
  const company = query.data;
  useHeaderMeta({ title: 'سجل حالة الشركة', breadcrumb: [{ label: 'الشركات', href: `#${PATHS.admin.companies}` }, { label: company?.name ?? '…', href: company && `#${platformCompanyPath(company.id)}` }] });
  const events = company?.history.filter((e) => e.action !== 'created') ?? [];

  return (
    <AsyncState isLoading={query.isLoading} isError={query.isError} onRetry={() => query.refetch()}>
      <PageHeading
        title={company ? `سجل حالة ${company.name}` : 'الشركة غير موجودة'}
        subtitle="جميع عمليات الإيقاف وإعادة التفعيل وأسبابها."
        action={
          <PlatformButton variant="secondary" className="w-45" onClick={() => navigate(company ? platformCompanyPath(company.id) : PATHS.admin.companies)}>
            العودة إلى التفاصيل
          </PlatformButton>
        }
      />
      <div className={`${CARD} @container p-4 min-[640px]:p-5`}>
        {events.length === 0 ? (
          <EmptyState title="لا توجد عمليات بعد" description="لم تُوقف هذه الشركة أو يُعَد تفعيلها." />
        ) : (
          <div role="table" aria-label="سجل الحالة">
            <div role="row" className={`${ROW} hidden h-11 rounded-xl bg-surface-2 text-[13px] font-semibold text-text-muted @min-[700px]:grid`}>
              {COLUMNS.map((c) => <span key={c} role="columnheader">{c}</span>)}
            </div>
            <div role="rowgroup" className="divide-y divide-border border-border @min-[700px]:border-b">
              {events.map((e, i) => (
                <div key={`${e.at}-${i}`} role="row" className={`${ROW} grid-cols-2 py-3 text-sm max-[639px]:first:pt-0 max-[639px]:last:pb-0 @min-[700px]:min-h-17 @min-[700px]:py-2`}>
                  <span role="cell" className="font-semibold">{ACTION_LABELS[e.action]}</span>
                  <span role="cell" className="justify-self-end tabular-nums @min-[700px]:justify-self-start"><bdi dir="ltr">{shortDate(e.at)} {clock(e.at)}</bdi></span>
                  <span role="cell">{e.actor}</span>
                  <span role="cell" className="justify-self-end @min-[700px]:justify-self-start"><CompanyStatus status={e.statusAfter} /></span>
                  <span role="cell" className={WIDE_CELL}>{e.reason}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </AsyncState>
  );
}
