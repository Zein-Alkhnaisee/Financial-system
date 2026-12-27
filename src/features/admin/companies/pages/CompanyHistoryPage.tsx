import { useNavigate } from 'react-router-dom';
import { EmptyState } from '@/ui';
import { AsyncState } from '@/components';
import { PATHS, platformCompanyPath } from '@/configs/paths';
import { PlatformButton, PlatformPage, Tile } from '@/features/platform';
import { CompanyCard } from '../components/CompanyCard.tsx';
import { MissingPage } from '../components/CompanyUi.tsx';
import { ActivityPanel } from '../components/ActivityPanel.tsx';
import { StatusTimeline } from '../components/StatusHistory.tsx';
import { useCompany } from '../components/useCompany.ts';
import { reportedDay } from '../services/companiesApi.ts';

const LIST = { label: 'الشركات', href: `#${PATHS.admin.companies}` };

/** PA06 / PA06-A: عمليات الإيقاف وإعادة التفعيل (الإنشاء لا يظهر إلا في ملخص التفاصيل) */
export function CompanyHistoryPage() {
  const navigate = useNavigate();
  const query = useCompany();
  const company = query.data;

  if (company === null) return <MissingPage crumb="الشركات" title="الشركة غير موجودة" description="تحقق من الرابط أو ارجع إلى القائمة." backLabel="العودة إلى الشركات" onBack={() => navigate(PATHS.admin.companies)} />;
  if (!company) {
    return (
      <PlatformPage crumbs={[LIST, { label: 'سجل الحالة' }]} title="سجل حالة الشركة">
        <AsyncState isLoading={query.isLoading} isError={query.isError} onRetry={() => query.refetch()} />
      </PlatformPage>
    );
  }

  const events = company.history.filter((e) => e.action !== 'created');
  return (
    <PlatformPage
      crumbs={[LIST, { label: company.name, href: `#${platformCompanyPath(company.id)}` }, { label: 'سجل الحالة' }]}
      title={`سجل حالة ${company.name}`}
      subtitle="جميع عمليات الإيقاف وإعادة التفعيل وأسبابها."
      actions={<PlatformButton variant="secondary" onClick={() => navigate(platformCompanyPath(company.id))}>العودة إلى التفاصيل</PlatformButton>}
      card={<CompanyCard company={company} />}
    >
      <Tile>
        <ActivityPanel company={company} today={reportedDay()} />
        <div className="mt-6 border-t border-border pt-6">
          {events.length > 0
            ? <StatusTimeline detailed events={events} />
            : <EmptyState title="لا توجد عمليات بعد" description="لم تُوقف هذه الشركة أو يُعَد تفعيلها." />}
        </div>
      </Tile>
    </PlatformPage>
  );
}
