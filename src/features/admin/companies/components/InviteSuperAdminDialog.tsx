import { useMutation } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { ConfirmDialog, TextField } from '@/ui';
import { isApiError } from '@/api';
import { PlatformAlert, platformInput } from '@/features/platform';
import { inviteSchemas } from '../schemas/companySchemas.ts';
import { inviteSuperAdmin } from '../services/provisioningApi.ts';
import type { PlatformCompany, SuperAdminInvitation, SuperAdminInvitee } from '../types/companies.types.ts';

/** resend: الدعوة نفسها برابط جديد (PA11-A). replace: بريد جديد (PA11-B/C). first: لا دعوة معروفة فالاسم والبريد مطلوبان */
export type InviteMode = 'resend' | 'replace' | 'first';

const COPY: Record<InviteMode, { title: string; text: string; confirm: string }> = {
  resend: { title: 'إعادة إرسال الدعوة', text: 'يُرسل رابط جديد إلى البريد المسجل، ويبطل الرابط السابق. صلاحية الدعوة 48 ساعة.', confirm: 'إعادة إرسال الدعوة' },
  replace: { title: 'استبدال البريد الإلكتروني', text: 'متاح فقط قبل وجود سوبر أدمن مفعّل. ستُرسل دعوة إلى البريد الجديد.', confirm: 'استبدال وإرسال الدعوة' },
  first: { title: 'دعوة السوبر أدمن', text: 'يصل رابط التفعيل إلى البريد، وصلاحيته 48 ساعة.', confirm: 'إرسال الدعوة' },
};

export function InviteSuperAdminDialog({ company, mode, invitee, onClose, onSent, onFailed }: {
  company: PlatformCompany;
  mode: InviteMode;
  invitee: SuperAdminInvitee | null;
  onClose: () => void;
  onSent: (invitation: SuperAdminInvitation) => void;
  onFailed: () => void;
}) {
  const copy = COPY[mode];
  const { control, handleSubmit, setError } = useForm({
    resolver: zodResolver(inviteSchemas[mode]),
    defaultValues: { superAdminName: '', superAdminEmail: '' },
  });
  const invite = useMutation({
    // الحقل الغائب يأخذه الخادم من آخر دعوة
    mutationFn: (v: { superAdminName: string; superAdminEmail: string }) => inviteSuperAdmin(company.id, v.superAdminName, v.superAdminEmail),
    onSuccess: onSent,
    onError: (error) => {
      onFailed();
      if (mode === 'resend' || !isApiError(error)) return;
      const name = error.errors?.admin_name?.[0];
      const email = error.code === 'EMAIL_TAKEN' ? 'البريد الإلكتروني مستخدم في حساب إداري. اختر بريدًا آخر.' : error.errors?.admin_email?.[0];
      if (name && mode === 'first') setError('superAdminName', { message: name });
      if (email) setError('superAdminEmail', { message: email });
    },
  });
  const onField = mode !== 'resend' && isApiError(invite.error) && (invite.error.code === 'EMAIL_TAKEN' || !!invite.error.errors?.admin_email);

  return (
    <ConfirmDialog
      open
      id="invite-super-admin"
      className="rl-dialog-wide"
      confirmClassName="rl-confirm-wide"
      title={copy.title}
      confirmLabel={copy.confirm}
      cancelLabel="إلغاء"
      loading={invite.isPending}
      onConfirm={handleSubmit((values) => invite.mutate(values))}
      onCancel={onClose}
    >
      <div className="flex flex-col gap-4 text-text">
        <p className="m-0 text-sm text-text-muted">{copy.text}</p>
        {mode === 'resend' && invitee && (
          <div className="rounded-sm bg-surface-2 px-4 py-3">
            <div className="text-[13px] text-text-muted">البريد الإلكتروني{invitee.fromRequest && ' (كما في طلب الإنشاء)'}</div>
            <bdi dir="ltr" className="font-bold break-all text-heading">{invitee.email}</bdi>
          </div>
        )}
        {invite.isError && !onField && <PlatformAlert title="تعذر إرسال الدعوة">{isApiError(invite.error) ? invite.error.message : 'أعد المحاولة.'}</PlatformAlert>}
        {mode === 'first' && (
          <Controller name="superAdminName" control={control} render={({ field, fieldState }) => (
            <TextField id="invite-admin-name" label="الاسم الكامل *" autoComplete="off" inputClassName={platformInput(!!fieldState.error)} error={fieldState.error?.message} value={field.value} onChange={field.onChange} />
          )} />
        )}
        {mode !== 'resend' && (
          <Controller name="superAdminEmail" control={control} render={({ field, fieldState }) => (
            <TextField id="invite-admin-email" label={mode === 'replace' ? 'البريد الإلكتروني الجديد *' : 'البريد الإلكتروني *'} hint="يجب ألا يكون مستخدمًا في أي حساب إداري." type="email" dir="ltr" autoComplete="off" inputClassName={platformInput(!!fieldState.error)} error={fieldState.error?.message} value={field.value} onChange={field.onChange} />
          )} />
        )}
      </div>
    </ConfirmDialog>
  );
}
