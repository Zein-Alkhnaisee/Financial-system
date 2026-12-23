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
const ROW = 'grid min-w-[800px] grid-cols-[1fr_1.7fr_1.25fr_1.3fr_3.4fr] items-center gap-4 px-5';

/** PA06 / PA06-A: عمليات الإيقاف وإعادة التفعيل (الإنشاء لا يظهر إلا في ملخص التفاصيل) */
export function CompanyHistoryPage() {
  const navigate = useNavigate();
  const query = useCompany();
  const company = query.data;
  useHeaderMeta({ title: 'سجل حالة الشركة', breadcrumb: [{ label: 'الشركات' }, { label: company?.name ?? '…' }] });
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
      <div className={`${CARD} overflow-x-auto p-5`}>
        {events.length === 0 ? (
          <EmptyState title="لا توجد عمليات بعد" description="لم تُوقف هذه الشركة أو يُعَد تفعيلها." />
        ) : (
          <div role="table" aria-label="سجل الحالة">
            <div role="row" className={`${ROW} h-11 rounded-xl bg-surface-2 text-[13px] font-semibold text-text-muted`}>
              {COLUMNS.map((c) => <span key={c} role="columnheader">{c}</span>)}
            </div>
            <div role="rowgroup" className="divide-y divide-border border-b border-border">
              {events.map((e) => (
                <div key={e.at} role="row" className={`${ROW} min-h-17 py-2 text-sm`}>
                  <span role="cell" className="font-semibold">{ACTION_LABELS[e.action]}</span>
                  <span role="cell" className="tabular-nums"><bdi dir="ltr">{shortDate(e.at)} {clock(e.at)}</bdi></span>
                  <span role="cell">{e.actor}</span>
                  <span role="cell"><CompanyStatus status={e.statusAfter} /></span>
                  <span role="cell">{e.reason}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </AsyncState>
  );
}
