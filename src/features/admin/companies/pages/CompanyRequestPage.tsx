import { useEffect, useState, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { ConfirmDialog, EmptyState, TextField } from '@/ui';
import { AsyncState } from '@/components';
import { isApiError } from '@/api';
import { PATHS, platformCompanyPath } from '@/configs/paths';
import { useHeaderMeta } from '@/layouts/DashboardLayout/HeaderActionsContext.tsx';
import { PlatformAlert, PlatformButton, PlatformStatus, platformInput, type PlatformStatusKind } from '@/features/platform';
import { CompanyRequestStatus } from '../components/CompanyRequestStatus.tsx';
import { CARD, PageHeading } from '../components/CompanyUi.tsx';
import { ReasonDialog } from '../components/ReasonDialog.tsx';
import { REQUEST_STATUS_LABELS, clock, shortDate } from '../components/companyFormat.ts';
import { isValidEmail } from '../schemas/companySchemas.ts';
import { POLL_MS, cancelCompanyRequest, getCompanyRequest, isCancellable, isRunning, retryCompanyRequest } from '../services/provisioningApi.ts';
import type { CompanyRequest } from '../types/companies.types.ts';

/** تفاصيل طلب إنشاء شركة ومتابعته (PA10-A إلى PA10-I) */
export function CompanyRequestPage() {
  const { requestId = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  useHeaderMeta({ title: 'تفاصيل طلب الإنشاء', breadcrumb: [{ label: 'طلبات إنشاء الشركات', href: `#${PATHS.platform.companyRequests}` }, { label: 'تفاصيل الطلب' }] });
  const query = useQuery({
    queryKey: ['platform', 'request', requestId],
    queryFn: () => getCompanyRequest(requestId),
    refetchInterval: (q) => (isRunning(q.state.data?.status) ? POLL_MS : false),
  });
  const notFound = isApiError(query.error) && query.error.status === 404;
  const { status, companyId } = query.data ?? {};
  const back = <PlatformButton variant="secondary" className="w-49" onClick={() => navigate(PATHS.platform.companyRequests)}>العودة إلى الطلبات</PlatformButton>;

  // الشركة تظهر في القائمة فور إنشائها، قبل اكتمال الطلب
  useEffect(() => {
    if (!status) return;
    void queryClient.invalidateQueries({ queryKey: ['platform', 'requests'] });
    if (companyId) void queryClient.invalidateQueries({ queryKey: ['platform', 'companies'] });
  }, [status, companyId, queryClient]);

  return (
    <AsyncState isLoading={query.isLoading} isError={query.isError && !notFound && !query.data} onRetry={() => query.refetch()}>
      {query.data ? (
        <RequestView key={`${query.data.id}-${query.data.status}`} request={query.data} back={back} />
      ) : (
        <div className={`${CARD} flex flex-col items-center gap-4 p-6`}>
          <EmptyState title="طلب الإنشاء غير موجود" description="تحقق من الرابط أو ارجع إلى الطلبات." />
          {back}
        </div>
      )}
    </AsyncState>
  );
}

const PANEL = `${CARD} flex flex-col gap-4 p-4 min-[640px]:p-6`;

function RequestView({ request, back }: { request: CompanyRequest; back: ReactNode }) {
  const { status, companyId } = request;
  return (
    <>
      <PageHeading title={`طلب الإنشاء رقم ${request.id}`} subtitle={`عرض حالة طلب إنشاء ${request.name}.`} action={back} />

      <section className={PANEL}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div className="min-w-0">
            <h3 className="m-0 text-[22px] font-bold leading-[1.45] text-heading">{request.name}</h3>
            <p className="m-0 text-[13px] text-text-muted">
              {!companyId && (status === 'cancelled' ? 'لم تُنشأ الشركة، فالطلب ملغى · ' : 'لم تُنشأ الشركة بعد · ')}
              معرّف الشركة: <bdi dir="ltr">{request.slug}</bdi>
            </p>
          </div>
          <CompanyRequestStatus status={status} className="w-37.5" />
        </div>
        {/* رقم التواصل والمبلغ المدفوع في التصميم لا يعيدهما الخادم */}
        <div className="grid gap-4 min-[640px]:grid-cols-2 min-[640px]:gap-5">
          <Group title="بيانات الطلب" rows={[
            ['رقم الطلب', <bdi key="id" dir="ltr">{request.id}</bdi>],
            ['تاريخ تقديم الطلب', <bdi key="at" dir="ltr">{shortDate(request.createdAt)} · {clock(request.createdAt)}</bdi>],
            ['مقدم الطلب', request.requestedBy ?? '—'],
            ['عدد المحاولات', request.attempts],
          ]} />
          <Group title="بيانات الدعوة" rows={[
            ['السوبر أدمن المدعو', request.superAdminName],
            ['البريد الإلكتروني', <bdi key="email" dir="ltr" className="break-all">{request.superAdminEmail}</bdi>],
          ]} />
        </div>
      </section>

      <section className={PANEL}>
        <h3 className="m-0 text-lg font-bold text-heading">مراحل الطلب</h3>
        <Stages request={request} />
        <div className="border-t border-border" />
        <Outcome request={request} />
      </section>
    </>
  );
}

function Group({ title, rows }: { title: string; rows: Array<[string, ReactNode]> }) {
  return (
    <div className="rounded-[9px] bg-surface-2 p-4">
      <h4 className="m-0 mb-2 text-[15px] font-bold text-heading">{title}</h4>
      <dl className="m-0 flex flex-col gap-2">
        {rows.map(([term, value]) => (
          <div key={term}>
            <dt className="text-[13px] text-text-muted">{term}</dt>
            <dd className="m-0 font-bold text-heading">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** المرحلتان تُستنتجان من وجود الشركة: قبلها قاعدة البيانات، وبعدها الدعوة */
function Stages({ request: { status, companyId } }: { request: CompanyRequest }) {
  type Stage = [PlatformStatusKind, string];
  const DONE: Stage = ['active', 'مكتمل'];
  const WAITING: Stage = ['neutral', status === 'cancelled' ? 'لم تبدأ' : 'بانتظار'];
  const current: Stage = status === 'failed' ? ['stopped', 'متعذر'] : status === 'provisioning' ? ['pending', 'قيد التنفيذ'] : WAITING;
  const stages: Array<[string, string, Stage]> = [
    ['تهيئة الشركة', 'إنشاء قاعدة الشركة وإعداداتها وعملة USD', companyId ? DONE : current],
    ['دعوة السوبر أدمن', 'الدعوة بالبريد الإلكتروني دون إظهار رابط أو كلمة مرور', status === 'completed' ? DONE : companyId ? current : WAITING],
  ];
  return (
    <ul className="m-0 flex list-none flex-col gap-3 p-0">
      {stages.map(([title, text, [kind, label]]) => (
        <li key={title} className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[15px] font-bold text-heading">{title}</div>
            <div className="text-xs text-text-muted">{text}</div>
          </div>
          <PlatformStatus kind={kind} label={label} className="w-30" />
        </li>
      ))}
    </ul>
  );
}

const TONE = { info: 'text-primary-text', success: 'text-success', danger: 'text-danger' } as const;

/** خلاصة الحالة وإجراءاتها */
function Outcome({ request }: { request: CompanyRequest }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState<'retry' | 'cancel' | null>(null);
  const update = (next: CompanyRequest) => queryClient.setQueryData(['platform', 'request', next.id], next);
  const refresh = () => void queryClient.invalidateQueries({ queryKey: ['platform', 'request', request.id] });
  const { status, companyId } = request;
  const inviteFailed = status === 'failed' && !!companyId;
  const reason = request.error?.message;

  const view: { tone: keyof typeof TONE; title: string; text: ReactNode } = {
    queued: { tone: 'info' as const, title: 'تم استلام الطلب', text: 'سيبدأ تنفيذ الطلب عند توفر الدور. يمكنك مغادرة الصفحة ومتابعة الحالة من قائمة الطلبات.' },
    provisioning: companyId
      ? { tone: 'info' as const, title: 'جارٍ إصدار دعوة السوبر أدمن', text: 'أُنشئت الشركة. يمكنك متابعة الحالة من قائمة الطلبات.' }
      : { tone: 'info' as const, title: 'جارٍ تهيئة الشركة', text: 'لا يمكن إلغاء الطلب أثناء التنفيذ. يمكنك متابعة الحالة من قائمة الطلبات.' },
    completed: { tone: 'success' as const, title: 'تم إنشاء الشركة وإصدار الدعوة', text: 'يُنشأ حساب السوبر أدمن فقط بعد قبول الدعوة، وهي صالحة 48 ساعة.' },
    failed: { tone: 'danger' as const, title: 'لم تنجح تهيئة الشركة', text: 'يمكنك إعادة المحاولة أو إلغاء الطلب قبل إنشاء الشركة.' },
    cancelled: { tone: 'info' as const, title: 'تم إلغاء الطلب', text: request.cancelledReason ? `سبب الإلغاء: ${request.cancelledReason}` : 'يمكن استخدام معرّف الشركة في طلب جديد.' },
  }[status];

  return (
    <>
      {inviteFailed ? (
        <PlatformAlert title="الشركة منشأة، وتعذر إصدار الدعوة">
          {reason && <>السبب: {reason}. </>}تُعاد محاولة خطوة الدعوة فقط، ولا يمكن إلغاء الطلب بعد إنشاء الشركة.
        </PlatformAlert>
      ) : (
        <div role="status" className="flex items-start gap-3">
          {isRunning(status) && <span aria-hidden="true" className="mt-0.5 size-5 flex-none animate-spin rounded-full border-2 border-primary/20 border-t-primary" />}
          <div>
            <div className={`text-[15px] font-bold ${TONE[view.tone]}`}>{view.title}</div>
            <p className="m-0 text-[13px] text-text-muted">{status === 'failed' && reason && <>السبب: {reason}. </>}{view.text}</p>
          </div>
        </div>
      )}
      <div className="flex flex-wrap gap-3 empty:hidden max-[479px]:[&>button]:w-full">
        {status === 'failed' && <PlatformButton variant="primary" className="w-45" onClick={() => setDialog('retry')}>{inviteFailed ? 'إعادة محاولة الدعوة' : 'إعادة المحاولة'}</PlatformButton>}
        {companyId && !isRunning(status) && <PlatformButton variant={status === 'completed' ? 'primary' : 'secondary'} className="w-55" onClick={() => navigate(platformCompanyPath(companyId))}>عرض تفاصيل الشركة</PlatformButton>}
        {isCancellable(request) && <PlatformButton variant="danger" className="w-40" onClick={() => setDialog('cancel')}>إلغاء الطلب</PlatformButton>}
      </div>

      {dialog === 'retry' && <RetryDialog request={request} onDone={update} onClose={() => setDialog(null)} />}
      {dialog === 'cancel' && (
        <ReasonDialog
          id="cancel-request"
          title="إلغاء طلب الإنشاء"
          intro="إلغاء الطلب مسموح فقط قبل إنشاء الشركة. يجب توثيق سبب الإلغاء."
          label="سبب الإلغاء *"
          placeholder="مثال: طلب رسمي قبل بدء تهيئة الشركة"
          confirmLabel="تأكيد الإلغاء"
          cancelLabel="العودة"
          danger
          notice={<PlatformAlert tone="warning" title={`طلب رقم ${request.id}`}>{request.name} · {REQUEST_STATUS_LABELS[status]}</PlatformAlert>}
          action={(text) => cancelCompanyRequest(request.id, text)}
          onDone={update}
          // بدأ التنفيذ أو تغيرت الحالة أثناء فتح النافذة
          onFailed={refresh}
          onClose={() => setDialog(null)}
        />
      )}
    </>
  );
}

/** PA10-G: يستأنف الطلب من الخطوة التي تعذرت، مع تصحيح البريد إن لزم */
function RetryDialog({ request, onDone, onClose }: { request: CompanyRequest; onDone: (r: CompanyRequest) => void; onClose: () => void }) {
  const [email, setEmail] = useState(request.superAdminEmail);
  const trimmed = email.trim();
  const valid = isValidEmail(trimmed);
  const retry = useMutation({
    mutationFn: () => retryCompanyRequest(request.id, trimmed.toLowerCase() === request.superAdminEmail.toLowerCase() ? undefined : trimmed),
    onSuccess: onDone,
  });
  const emailFailure = isApiError(retry.error) ? retry.error.errors?.admin_email?.[0] ?? (retry.error.code === 'EMAIL_TAKEN' ? retry.error.message : undefined) : undefined;

  return (
    <ConfirmDialog
      open
      id="retry-request"
      className="rl-invite-dialog"
      confirmClassName="rl-confirm-accent rl-confirm-wide"
      title="إعادة محاولة طلب الإنشاء"
      confirmLabel="إعادة المحاولة"
      cancelLabel="إلغاء"
      confirmDisabled={!valid}
      loading={retry.isPending}
      onConfirm={() => retry.mutate()}
      onCancel={onClose}
    >
      <div className="flex flex-col gap-4 text-text">
        <p className="m-0 text-sm text-text-muted">سيُعاد تنفيذ الطلب نفسه من الخطوة التي تعذرت. يمكنك تصحيح بريد السوبر أدمن إن لزم.</p>
        {retry.isError && !emailFailure && <PlatformAlert title="تعذرت إعادة المحاولة">{isApiError(retry.error) ? retry.error.message : 'أعد المحاولة.'}</PlatformAlert>}
        <TextField
          id="retry-email"
          label="البريد الإلكتروني للسوبر أدمن (اختياري)"
          hint="اترك البريد الحالي أو أدخل بريدًا صالحًا غير مستخدم."
          type="email"
          dir="ltr"
          autoComplete="off"
          inputClassName={platformInput(!valid || !!emailFailure)}
          error={valid ? emailFailure : 'البريد الإلكتروني غير صالح'}
          value={email}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)}
        />
      </div>
    </ConfirmDialog>
  );
}
