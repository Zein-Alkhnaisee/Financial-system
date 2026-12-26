import { Link } from 'react-router-dom';
import { PATHS } from '@/configs/paths';
import { PERM } from '@/configs/permissions';
import { useCan } from '@/hooks/useCan';
import { EmptyState } from '@/ui';

/** يُعرض بدل الأقسام التي ليس لها endpoint بعد عند الاتصال بالـ API الفعلي (VITE_USE_MOCKS=false) */
export function NotConnectedPage() {
  const platform = useCan()(PERM.platformCompaniesView);
  return (
    <section className="rounded-md border border-border bg-surface p-6 shadow-card">
      <EmptyState
        title="هذا القسم غير متاح بعد"
        description="لم يُربط بالخادم حتى الآن، وسيظهر هنا عند جاهزية الـ API الخاص به."
        action={
          <Link to={platform ? PATHS.admin.companies : PATHS.admin.security} className="text-sm/5.5 font-medium text-primary-text no-underline hover:underline">
            {platform ? 'العودة إلى الشركات' : 'الانتقال إلى الأدمن والدعوات'}
          </Link>
        }
      />
    </section>
  );
}
