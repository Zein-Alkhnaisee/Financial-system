import { useQueryClient } from '@tanstack/react-query';
import { isApiError } from '@/api';
import { PlatformAlert } from '@/features/platform';
import { changeCompanyStatus } from '../services/companiesApi.ts';
import { CompanyName, cardState } from './CompanyUi.tsx';
import type { PlatformCompany } from '../types/companies.types.ts';
import { ReasonDialog } from './ReasonDialog.tsx';

const COPY = {
  suspended: {
    title: 'إيقاف الشركة',
    label: 'سبب الإيقاف *',
    placeholder: 'اكتب سبب الإيقاف…',
    confirm: 'تأكيد إيقاف الشركة',
    tone: 'warning',
    noticeTitle: 'سيتم إيقاف الوصول لهذه الشركة فقط',
    notice: (
      <>
        تُلغى جلسات مستخدمي الشركة وتُمنع العمليات المالية الاختيارية واعتماد التوزيعات الجديدة.
        <br />
        الطلبات والحجوزات محفوظة، والمهل تستمر، ولا يتأثر استثمار المساهمين بذاته.
      </>
    ),
  },
  reactivated: {
    title: 'إعادة تفعيل الشركة',
    label: 'سبب إعادة التفعيل *',
    placeholder: 'اكتب سبب إعادة التفعيل…',
    confirm: 'تأكيد إعادة التفعيل',
    tone: 'info',
    noticeTitle: 'ماذا سيحدث بعد إعادة التفعيل؟',
    notice: <>يُتاح الوصول من جديد بعد تسجيل الدخول. لا تعود الجلسات الملغاة ولا تُنشأ عمليات مالية تلقائيًا.</>,
  },
} as const;

export type CompanyStatusAction = keyof typeof COPY;

/** PA04 إيقاف الشركة، PA05 إعادة تفعيلها */
export function CompanyStatusDialog({ company, action, onClose, onDone }: {
  company: PlatformCompany;
  action: CompanyStatusAction;
  onClose: () => void;
  onDone: () => void;
}) {
  const copy = COPY[action];
  const queryClient = useQueryClient();
  const refreshList = () => void queryClient.invalidateQueries({ queryKey: ['platform', 'companies'] });

  return (
    <ReasonDialog
      id="company-status"
      title={copy.title}
      subject={<CompanyName name={company.name} slug={company.slug} state={cardState(company)} />}
      label={copy.label}
      placeholder={copy.placeholder}
      confirmLabel={copy.confirm}
      danger={action === 'suspended'}
      notice={<PlatformAlert tone={copy.tone} title={copy.noticeTitle}>{copy.notice}</PlatformAlert>}
      action={(reason) => changeCompanyStatus(company.id, action, reason)}
      onDone={(updated) => {
        queryClient.setQueryData(['platform', 'company', company.id], updated);
        refreshList();
        onDone();
      }}
      onFailed={(error) => {
        // تغيرت الحالة من مكان آخر: نحدّث الشاشة خلف النافذة
        if (isApiError(error) && error.code.startsWith('TENANT_ALREADY_')) {
          void queryClient.invalidateQueries({ queryKey: ['platform', 'company', company.id] });
          refreshList();
        }
      }}
      onClose={onClose}
    />
  );
}
