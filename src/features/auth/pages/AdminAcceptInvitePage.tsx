import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { CircleCheck, Clock, Unlink } from 'lucide-react';
import type { z } from 'zod';
import { Button, TextField } from '@/ui';
import { PATHS } from '@/configs/paths';
import { useAuthStore } from '@/store/authStore';
import { AdminAuthSplit } from '../components/AdminAuthShell.tsx';
import { AuthNotice } from '../components/AuthNotice.tsx';
import { acceptAdminInvite, validateInviteToken } from '../services/adminAuthService.ts';
import { acceptInviteSchema } from '../schemas/authSchemas.ts';
import { AuthApiError } from '../types/auth.types.ts';
import { noticeForError, type AuthNoticeKey } from '../utils/authNotices.ts';
import { AUTH_BUTTON, AUTH_CENTER_HEAD, AUTH_FIELDS, AUTH_FLOW_TITLE, AUTH_INPUT, AUTH_SUBTITLE } from '@/layouts/AuthLayout';

/** دعوة لا يمكن قبولها (SA-A12 / A13 / A14). الداعي سوبر أدمن الشركة، أو مدير المنصة إن كان المدعو هو السوبر أدمن */
const DEAD_INVITE = {
  'invite-expired': { icon: Clock, title: 'انتهت صلاحية الدعوة', body: 'انتهت مهلة الدعوة البالغة 48 ساعة. تواصل مع من دعاك لإعادة إرسالها.' },
  'invite-used': { icon: CircleCheck, title: 'الدعوة مستخدمة', body: 'لا يمكن استخدام رابط الدعوة أكثر من مرة. إن فعّلت حسابك فادخل ببريدك وكلمة مرورك.' },
  'invalid-token': { icon: Unlink, title: 'الدعوة ملغاة أو غير صالحة', body: 'لا يمكن تفعيل الحساب بهذا الرابط. اطلب دعوة جديدة ممن دعاك.' },
} as const;
const deadCode = (error: unknown) => (error instanceof AuthApiError && error.code in DEAD_INVITE ? (error.code as keyof typeof DEAD_INVITE) : null);

/** 05.04 — الرابط: #/admin/accept-invite?token=... (التوكن من رسالة الدعوة، صالح 48 ساعة ولمرة واحدة) */
export function AdminAcceptInvitePage() {
  const navigate = useNavigate();
  const login = useAuthStore((s) => s.login);
  const [params] = useSearchParams();
  const { token: routeToken } = useParams();
  const token = routeToken ?? params.get('token') ?? '';
  const [notice, setNotice] = useState<AuthNoticeKey | null>(null);

  const [dead, setDead] = useState<keyof typeof DEAD_INVITE | null>(null);

  const invite = useQuery({
    queryKey: ['admin', 'invite-token', token],
    queryFn: () => validateInviteToken(token),
    enabled: token.length > 0,
    retry: false,
  });

  const { control, handleSubmit, formState: { isSubmitting } } = useForm({
    resolver: zodResolver(acceptInviteSchema),
    values: { name: invite.data?.name ?? '', password: '', confirm: '' },
  });

  async function onSubmit(values: z.infer<typeof acceptInviteSchema>) {
    setNotice(null);
    try {
      const session = await acceptAdminInvite(token, { name: values.name, password: values.password });
      if (!session) {
        // الخادم ينشئ الحساب ولا يسجّل الدخول: يدخل ببريده من شاشة الدخول
        navigate(PATHS.admin.login, { replace: true, state: { notice: 'invite-accepted' } });
        return;
      }
      login({ token: session.token, role: 'admin', user: session.user, permissions: session.permissions });
      navigate(PATHS.admin.home, { replace: true });
    } catch (error) {
      // انتهت الدعوة أو أُلغيت أثناء تعبئة النموذج
      const code = deadCode(error);
      if (code) setDead(code);
      else setNotice(noticeForError(error));
    }
  }

  const deadInvite = token.length === 0 ? 'invalid-token' : dead ?? deadCode(invite.error);
  if (deadInvite) {
    const { icon: Icon, title, body } = DEAD_INVITE[deadInvite];
    return (
      <AdminAuthSplit variant="accept-invite">
        <div className={AUTH_CENTER_HEAD}>
          <span className="mb-6 inline-flex size-14 items-center justify-center rounded-full border border-danger/20 bg-danger-soft text-danger" aria-hidden="true"><Icon size={24} /></span>
          <h1 className={AUTH_FLOW_TITLE}>{title}</h1>
          <p className={AUTH_SUBTITLE}>{body}</p>
        </div>
        <Button className={AUTH_BUTTON} onClick={() => navigate(PATHS.admin.login)}>العودة إلى تسجيل الدخول</Button>
      </AdminAuthSplit>
    );
  }
  // الدعوة قد تكون سليمة: انقطاع شبكة أو محاولات كثيرة أو شركة موقوفة
  if (invite.isError) {
    return (
      <AdminAuthSplit variant="accept-invite">
        <h1 className={AUTH_FLOW_TITLE}>تعذر التحقق من الدعوة</h1>
        <AuthNotice notice={noticeForError(invite.error)} />
        <Button className={AUTH_BUTTON} loading={invite.isFetching} onClick={() => void invite.refetch()}>إعادة المحاولة</Button>
      </AdminAuthSplit>
    );
  }

  return (
    <AdminAuthSplit variant="accept-invite">
      <div className={AUTH_CENTER_HEAD}>
        <span className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-success/25 bg-success-soft px-3 py-1 text-xs/5 font-medium text-success">
          <span className="size-1.5 rounded-full bg-success" aria-hidden="true" />
          دعوة سارية · صالحة لمدة 48 ساعة
        </span>
        <h1 className={AUTH_FLOW_TITLE}>قبول دعوة الانضمام للإدارة</h1>
        {invite.data ? (
          <p className={AUTH_SUBTITLE}>
            دعوة موجهة إلى <bdi dir="ltr" className="font-medium text-text">{invite.data.email}</bdi>
          </p>
        ) : (
          <p className={AUTH_SUBTITLE}>جارٍ التحقق من الدعوة…</p>
        )}
      </div>

      {invite.data && (
        <>
          {notice && <AuthNotice notice={notice} />}
          <dl className="m-0 mb-5 flex items-center justify-between gap-3 rounded-md border border-border bg-primary-soft px-4 py-3 text-sm/5">
            <dt className="text-text-muted">الدور الممنوح</dt>
            <dd className="m-0 font-medium text-primary-text">
              {invite.data.permissionNames?.length ? `${invite.data.permissionsCount} صلاحيات محددة` : invite.data.permissionsCount === 0 && invite.data.companyName ? `حساب إداري في ${invite.data.companyName}` : `${invite.data.roleLabel} (صلاحيات محددة)`}
            </dd>
          </dl>
          <form onSubmit={handleSubmit(onSubmit)} noValidate className={AUTH_FIELDS}>
            <Controller name="name" control={control} render={({ field, fieldState }) => (
              <TextField id="invite-name" name="name" label="الاسم الكامل" autoComplete="name" inputClassName={AUTH_INPUT} value={field.value} onChange={field.onChange} error={fieldState.error?.message} />
            )} />
            <Controller name="password" control={control} render={({ field, fieldState }) => (
              <TextField id="invite-password" name="password" label="كلمة المرور (8+ أحرف، حرف ورقم)" type="password" dir="ltr" autoComplete="new-password" inputClassName={AUTH_INPUT} value={field.value} onChange={field.onChange} error={fieldState.error?.message} />
            )} />
            <Controller name="confirm" control={control} render={({ field, fieldState }) => (
              <TextField id="invite-confirm" name="confirm" label="تأكيد كلمة المرور" type="password" dir="ltr" autoComplete="new-password" inputClassName={AUTH_INPUT} value={field.value} onChange={field.onChange} error={fieldState.error?.message} />
            )} />
            <Button type="submit" className={AUTH_BUTTON} loading={isSubmitting} loadingText="جارٍ التفعيل…">تفعيل الحساب والمتابعة</Button>
          </form>
        </>
      )}
    </AdminAuthSplit>
  );
}
