import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ConfirmDialog, Textarea } from '@/ui';
import { PlatformAlert } from '@/features/platform';
import { changeCompanyStatus } from '../services/companiesApi.ts';
import type { PlatformCompany } from '../types/companies.types.ts';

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

/** PA04 إيقاف الشركة، PA05 إعادة تفعيلها. تُركَّب عند الفتح فقط فيبدأ السبب فارغًا */
export function CompanyStatusDialog({ company, action, onClose, onDone }: {
  company: PlatformCompany;
  action: CompanyStatusAction;
  onClose: () => void;
  onDone: () => void;
}) {
  const copy = COPY[action];
  const queryClient = useQueryClient();
  const [reason, setReason] = useState('');
  const [touched, setTouched] = useState(false);
  const valid = reason.trim().length > 0;
  const change = useMutation({
    mutationFn: () => changeCompanyStatus(company.id, action, reason),
    onSuccess: (updated) => {
      queryClient.setQueryData(['platform', 'company', company.id], updated);
      void queryClient.invalidateQueries({ queryKey: ['platform', 'companies'] });
      onDone();
    },
  });

  return (
    <ConfirmDialog
      open
      showClose
      id="company-status"
      className="rl-status-dialog"
      confirmClassName={`rl-confirm-wide ${action === 'suspended' ? 'rl-confirm-danger' : ''}`}
      title={copy.title}
      confirmLabel={copy.confirm}
      cancelLabel="إلغاء"
      confirmDisabled={!valid}
      loading={change.isPending}
      onConfirm={() => change.mutate()}
      onCancel={onClose}
    >
      <div className="flex flex-col gap-4.5 text-text">
        <strong className="text-[17px] text-heading">{company.name}</strong>
        <PlatformAlert tone={copy.tone} title={copy.noticeTitle}>{copy.notice}</PlatformAlert>
        {change.isError && <PlatformAlert title="تعذر تنفيذ الإجراء">لم تتغير حالة الشركة. أعد المحاولة.</PlatformAlert>}
        <Textarea
          id="status-reason"
          label={copy.label}
          rows={3}
          placeholder={copy.placeholder}
          value={reason}
          onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setReason(e.target.value)}
          onBlur={() => setTouched(true)}
          error={touched && !valid ? 'يرجى إدخال سبب واضح قبل المتابعة.' : undefined}
        />
      </div>
    </ConfirmDialog>
  );
}
