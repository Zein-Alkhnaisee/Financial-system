import { useEffect, useState, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, X } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { ConfirmDialog, TextField, cx } from '@/ui';
import { AsyncState } from '@/components';
import { isApiError } from '@/api';
import { PATHS, platformCompanyPath } from '@/configs/paths';
import { BankCard, Facts, PlatformAlert, PlatformButton, PlatformPage, Tile, platformInput } from '@/features/platform';
import { CompanyRequestStatus, requestCard } from '../components/CompanyRequestStatus.tsx';
import { MissingPage } from '../components/CompanyUi.tsx';
import { ReasonDialog } from '../components/ReasonDialog.tsx';
import { REQUEST_STATUS_LABELS, clock, shortDate } from '../components/companyFormat.ts';
import { isValidEmail } from '../schemas/companySchemas.ts';
import { POLL_MS, cancelCompanyRequest, getCompanyRequest, isCancellable, isRunning, retryCompanyRequest } from '../services/provisioningApi.ts';
import type { CompanyRequest } from '../types/companies.types.ts';

const CRUMBS = [{ label: 'طلبات إنشاء الشركات', href: `#${PATHS.platform.companyRequests}` }, { label: 'تفاصيل الطلب' }];

/** تفاصيل طلب إنشاء شركة ومتابعته (PA10-A إلى PA10-I) */
export function CompanyRequestPage() {
  const { requestId = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['platform', 'request', requestId],
    queryFn: () => getCompanyRequest(requestId),
    refetchInterval: (q) => (isRunning(q.state.data?.status) ? POLL_MS : false),
  });
  const notFound = isApiError(query.error) && query.error.status === 404;
  const { status, companyId } = query.data ?? {};
  const toList = () => navigate(PATHS.platform.companyRequests);

  // الشركة تظهر في القائمة فور إنشائها، قبل اكتمال الطلب
  useEffect(() => {
    if (!status) return;
    void queryClient.invalidateQueries({ queryKey: ['platform', 'requests'] });
    if (companyId) void queryClient.invalidateQueries({ queryKey: ['platform', 'companies'] });
  }, [status, companyId, queryClient]);

  if (query.data) return <RequestView key={`${query.data.id}-${query.data.status}`} request={query.data} onBack={toList} />;
  if (notFound) return <MissingPage crumb="طلبات إنشاء الشركات" title="طلب الإنشاء غير موجود" description="تحقق من الرابط أو ارجع إلى الطلبات." backLabel="العودة إلى الطلبات" onBack={toList} />;
  return (
    <PlatformPage crumbs={CRUMBS} title="تفاصيل طلب الإنشاء">
      <AsyncState isLoading={query.isLoading} isError={query.isError} onRetry={() => query.refetch()} />
    </PlatformPage>
  );
}

function RequestView({ request, onBack }: { request: CompanyRequest; onBack: () => void }) {
  const { status, companyId } = request;
  return (
    <PlatformPage
      crumbs={CRUMBS}
      title={request.name}
      badge={<CompanyRequestStatus pill status={status} />}
      subtitle={<>طلب الإنشاء رقم <bdi dir="ltr">{request.id}</bdi>{!companyId && (status === 'cancelled' ? '، ولم تُنشأ الشركة لأن الطلب ملغى.' : '، ولم تُنشأ الشركة بعد.')}</>}
      actions={<PlatformButton variant="secondary" onClick={onBack}>العودة إلى الطلبات</PlatformButton>}
      card={<BankCard title={request.name} code={request.slug} label={status !== 'completed' && REQUEST_STATUS_LABELS[status]} footLabel="السوبر أدمن" foot={request.superAdminName} {...requestCard(request)} />}
      aside={
        // رقم التواصل والمبلغ المدفوع في التصميم لا يعيدهما الخادم
        <Tile title="بيانات الطلب">
          <Facts rows={[
            ['تاريخ تقديم الطلب', <bdi key="at" dir="ltr">{shortDate(request.createdAt)} {clock(request.createdAt)}</bdi>],
            ['مقدم الطلب', request.requestedBy ?? '—'],
            ['عدد المحاولات', request.attempts],
            ['السوبر أدمن المدعو', request.superAdminName],
            ['البريد الإلكتروني', <bdi key="email" dir="ltr" className="break-all">{request.superAdminEmail}</bdi>],
          ]} />
        </Tile>
      }
    >
      <Tile title="مراحل الطلب">
        <Stages request={request} />
        <div className="mt-6 border-t border-border pt-6"><Outcome request={request} /></div>
      </Tile>
    </PlatformPage>
  );
}

type StageState = 'done' | 'running' | 'failed' | 'waiting';

const STAGE: Record<StageState, { label: string; text: string; dot: string }> = {
  done: { label: 'مكتمل', text: 'text-success', dot: 'bg-primary text-white' },
  running: { label: 'قيد التنفيذ', text: 'text-primary-text', dot: 'bg-primary-soft text-primary-text' },
  failed: { label: 'متعذر', text: 'text-danger', dot: 'bg-danger text-white' },
  waiting: { label: 'بانتظار', text: 'text-text-muted', dot: 'bg-surface-2 text-text-muted' },
};

/** المرحلتان تُستنتجان من وجود الشركة: قبلها قاعدة البيانات، وبعدها الدعوة */
function Stages({ request: { status, companyId } }: { request: CompanyRequest }) {
  const current: StageState = status === 'failed' ? 'failed' : status === 'provisioning' ? 'running' : 'waiting';
  const stages: Array<[string, string, StageState]> = [
    ['تهيئة الشركة', 'إنشاء قاعدة الشركة وإعداداتها وعملة USD', companyId ? 'done' : current],
    ['دعوة السوبر أدمن', 'الدعوة بالبريد الإلكتروني دون إظهار رابط أو كلمة مرور', status === 'completed' ? 'done' : companyId ? current : 'waiting'],
  ];
  return (
    <ol className="m-0 flex list-none flex-col p-0">
      {stages.map(([title, text, state], i) => (
        <li key={title} className="relative flex gap-4 pb-7 last:pb-0">
          {i < stages.length - 1 && <span aria-hidden="true" className={cx('absolute start-5.25 top-11 bottom-0 w-0.5', state === 'done' ? 'bg-primary' : 'bg-border')} />}
          <span aria-hidden="true" className={cx('relative inline-flex size-11 flex-none items-center justify-center rounded-full text-base font-bold', STAGE[state].dot)}>
            {state === 'done' ? <Check size={20} /> : state === 'failed' ? <X size={20} /> : i + 1}
            {state === 'running' && <span className="absolute inset-0 animate-spin rounded-full motion-reduce:animate-none border-[2.5px] border-primary/20 border-t-primary" />}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <h3 className="m-0 text-base font-bold text-heading">{title}</h3>
              <span className={cx('text-sm font-semibold', STAGE[state].text)}>{state === 'waiting' && status === 'cancelled' ? 'لم تبدأ' : STAGE[state].label}</span>
            </div>
            <p className="m-0 text-sm/6 text-text-muted">{text}</p>
          </div>
        </li>
      ))}
    </ol>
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
        <div role="status">
          <h3 className={`m-0 text-lg leading-[1.55] font-bold ${TONE[view.tone]}`}>{view.title}</h3>
          <p className="m-0 max-w-[70ch] text-[15px]/7 text-text-muted">{status === 'failed' && reason && <>السبب: {reason}. </>}{view.text}</p>
        </div>
      )}
      <div className="mt-5 flex flex-wrap gap-3 empty:hidden max-[479px]:[&>button]:w-full">
        {status === 'failed' && <PlatformButton variant="primary" onClick={() => setDialog('retry')}>{inviteFailed ? 'إعادة محاولة الدعوة' : 'إعادة المحاولة'}</PlatformButton>}
        {companyId && !isRunning(status) && <PlatformButton variant={status === 'completed' ? 'primary' : 'secondary'} onClick={() => navigate(platformCompanyPath(companyId))}>عرض تفاصيل الشركة</PlatformButton>}
        {isCancellable(request) && <PlatformButton variant="danger" onClick={() => setDialog('cancel')}>إلغاء الطلب</PlatformButton>}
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
      className="rl-dialog-wide"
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
