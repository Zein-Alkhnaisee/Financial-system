import { useEffect, useState, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Check, Inbox, Mail, X, type LucideIcon } from 'lucide-react';
import { useLocation, useNavigate, useNavigationType, useParams } from 'react-router-dom';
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
  // قادم للتو من نموذج الإنشاء. تحديث الصفحة أو الرجوع إليها لا يعيد العرض
  const { state } = useLocation();
  const arrivedBy = useNavigationType();
  const fresh = arrivedBy !== 'POP' && !!(state as { fresh?: boolean } | null)?.fresh;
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

  if (query.data) return <RequestView key={query.data.id} request={query.data} fresh={fresh} onBack={toList} />;
  if (notFound) return <MissingPage crumb="طلبات إنشاء الشركات" title="طلب الإنشاء غير موجود" description="تحقق من الرابط أو ارجع إلى الطلبات." backLabel="العودة إلى الطلبات" onBack={toList} />;
  return (
    <PlatformPage crumbs={CRUMBS} title="تفاصيل طلب الإنشاء">
      <AsyncState isLoading={query.isLoading} isError={query.isError} onRetry={() => query.refetch()} />
    </PlatformPage>
  );
}

/** المرحلة التي بلغها الطلب: 0 الاستلام، 1 تهيئة الشركة، 2 الدعوة، 3 اكتمل */
const stepOf = ({ status, companyId }: CompanyRequest) =>
  status === 'completed' ? 3 : companyId ? 2 : status === 'provisioning' || status === 'failed' ? 1 : 0;

const STEP_MS = 1100;

/** الخادم قد ينهي أكثر من مرحلة بين قراءتين: نعرضها واحدة تلو الأخرى حتى نبلغ الحالة الفعلية */
function usePacedRequest(request: CompanyRequest, fresh: boolean): CompanyRequest {
  const actual = stepOf(request);
  const [step, setStep] = useState(fresh ? 0 : actual);
  useEffect(() => {
    if (step === actual) return;
    const timer = setTimeout(() => setStep(step < actual ? step + 1 : actual), step < actual ? STEP_MS : 0);
    return () => clearTimeout(timer);
  }, [step, actual]);
  return step < actual ? { ...request, status: step === 0 ? 'queued' : 'provisioning', companyId: step === 2 ? request.companyId : null } : request;
}

function RequestView({ request, fresh, onBack }: { request: CompanyRequest; fresh: boolean; onBack: () => void }) {
  const shown = usePacedRequest(request, fresh);
  const { status } = shown;
  return (
    <PlatformPage
      crumbs={CRUMBS}
      title={request.name}
      badge={<CompanyRequestStatus pill status={status} />}
      subtitle={<>طلب الإنشاء رقم <bdi dir="ltr">{request.id}</bdi></>}
      actions={<PlatformButton variant="secondary" onClick={onBack}>العودة إلى الطلبات</PlatformButton>}
      card={<BankCard title={request.name} code={request.slug} label={status !== 'completed' && REQUEST_STATUS_LABELS[status]} footLabel="السوبر أدمن" foot={request.superAdminName} {...requestCard(shown)} />}
      aside={
        // رقم التواصل والمبلغ المدفوع في التصميم لا يعيدهما الخادم
        <Tile title="بيانات الطلب">
          <Facts rows={[
            ['السوبر أدمن', request.superAdminName],
            ['البريد الإلكتروني', <bdi key="email" dir="ltr" className="break-all">{request.superAdminEmail}</bdi>],
            ['مقدم الطلب', request.requestedBy ?? '—'],
            ['تاريخ التقديم', <bdi key="at" dir="ltr">{shortDate(request.createdAt)} {clock(request.createdAt)}</bdi>],
            ...(status === 'completed' && request.completedAt ? [['تاريخ الاكتمال', <bdi key="done" dir="ltr">{shortDate(request.completedAt)} {clock(request.completedAt)}</bdi>] as [string, ReactNode]] : []),
            ...(request.attempts > 1 ? [['عدد المحاولات', request.attempts] as [string, ReactNode]] : []),
          ]} />
        </Tile>
      }
    >
      <Tile>
        <Progress request={shown} />
        <Stages request={shown} />
        {shown === request && <Actions key={status} request={request} />}
      </Tile>
    </PlatformPage>
  );
}

const STAGE_ICONS: LucideIcon[] = [Inbox, Building2, Mail];

/** أين وصل الطلب الآن: مؤشر دائري كبير وجملة واحدة */
function Progress({ request }: { request: CompanyRequest }) {
  const { status, companyId, error } = request;
  const view: { title: string; text: ReactNode } = {
    queued: { title: 'تم استلام الطلب', text: 'يبدأ التنفيذ عند توفر الدور.' },
    provisioning: companyId
      ? { title: 'جارٍ إصدار دعوة السوبر أدمن', text: 'أُنشئت الشركة، ونرسل الدعوة إلى بريد السوبر أدمن.' }
      : { title: 'جارٍ تهيئة الشركة', text: 'ننشئ قاعدة بيانات الشركة وإعداداتها وعملة USD.' },
    completed: { title: 'تم إنشاء الشركة وإصدار الدعوة', text: 'يُنشأ حساب السوبر أدمن بعد قبول الدعوة، وهي صالحة 48 ساعة.' },
    failed: companyId
      ? { title: 'الشركة منشأة، وتعذر إصدار الدعوة', text: 'تُعاد محاولة خطوة الدعوة فقط، ولا يمكن إلغاء الطلب بعد إنشاء الشركة.' }
      : { title: 'لم تنجح تهيئة الشركة', text: 'يمكنك إعادة المحاولة، أو إلغاء الطلب قبل إنشاء الشركة.' },
    cancelled: { title: 'تم إلغاء الطلب', text: request.cancelledReason ? `سبب الإلغاء: ${request.cancelledReason}` : 'يمكن استخدام معرّف الشركة في طلب جديد.' },
  }[status];
  const running = isRunning(status);
  const Icon = status === 'completed' ? Check : running ? STAGE_ICONS[stepOf(request)] : X;

  return (
    <div className="flex flex-col items-center pt-3 text-center">
      <span aria-hidden="true" data-state={running ? 'running' : status} className="rl-orbit">
        <Icon key={view.title} size={40} strokeWidth={status === 'completed' ? 2.6 : 1.8} className="rl-pop" />
      </span>
      <div role="status" className="mt-6 min-h-[66px]">
        <h2 className="m-0 text-[22px] leading-[1.55] font-bold text-heading">{view.title}</h2>
        <p className="m-0 mt-1 max-w-[56ch] text-[15px]/7 text-text-muted">{status === 'failed' && error && <>السبب: {error.message}. </>}{view.text}</p>
      </div>
      {running && <p className="m-0 text-[13px] text-text-muted">تتحدث الحالة تلقائيًا، ويمكنك مغادرة الصفحة دون أن يتوقف الطلب.</p>}
    </div>
  );
}

type StageState = 'done' | 'running' | 'failed' | 'waiting';

const STAGE: Record<StageState, { label: string; text: string; dot: string }> = {
  done: { label: 'مكتمل', text: 'text-success', dot: 'bg-primary text-white' },
  running: { label: 'قيد التنفيذ', text: 'text-primary-text', dot: 'bg-primary-soft text-primary-text ring-2 ring-primary' },
  failed: { label: 'متعذر', text: 'text-danger', dot: 'bg-danger text-white' },
  waiting: { label: 'بانتظار', text: 'text-text-muted', dot: 'bg-surface-2 text-text-muted' },
};

/** المراحل بالترتيب. تُستنتج من وجود الشركة: قبلها قاعدة البيانات، وبعدها الدعوة */
function Stages({ request }: { request: CompanyRequest }) {
  const { status } = request;
  const at = stepOf(request);
  const stages = ['استلام الطلب', 'تهيئة الشركة', 'دعوة السوبر أدمن'].map((title, i) => {
    // الاستلام تم بمجرد وجود الطلب
    const state: StageState = i === 0 || i < at ? 'done' : i > at ? 'waiting' : status === 'failed' ? 'failed' : 'running';
    return { title, state };
  });
  return (
    <ol className="m-0 mt-7 grid list-none grid-cols-3 border-t border-border p-0 pt-7">
      {stages.map(({ title, state }, i) => (
        <li key={title} className="relative flex flex-col items-center px-1 text-center">
          {i > 0 && <span aria-hidden="true" data-state={state} className="rl-track absolute start-[calc(-50%+28px)] end-[calc(50%+28px)] top-[17px]" />}
          <span aria-hidden="true" className={cx('inline-flex size-9 items-center justify-center rounded-full text-sm font-bold transition-colors duration-300', STAGE[state].dot)}>
            {state === 'done' ? <Check size={18} className="rl-pop" /> : state === 'failed' ? <X size={18} /> : i + 1}
          </span>
          <h3 className="m-0 mt-2.5 text-sm/6 font-bold text-heading min-[640px]:text-[15px]/6">{title}</h3>
          <span className={cx('text-[13px]/5 font-semibold', STAGE[state].text)}>{state === 'waiting' && status === 'cancelled' ? 'لم تبدأ' : STAGE[state].label}</span>
        </li>
      ))}
    </ol>
  );
}

/** ما يمكن فعله في الحالة الحالية */
function Actions({ request }: { request: CompanyRequest }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState<'retry' | 'cancel' | null>(null);
  const update = (next: CompanyRequest) => queryClient.setQueryData(['platform', 'request', next.id], next);
  const refresh = () => void queryClient.invalidateQueries({ queryKey: ['platform', 'request', request.id] });
  const { status, companyId } = request;

  return (
    <>
      <div className="mt-8 flex flex-wrap justify-center gap-3 empty:hidden max-[479px]:[&>button]:w-full">
        {status === 'failed' && <PlatformButton variant="primary" onClick={() => setDialog('retry')}>{companyId ? 'إعادة محاولة الدعوة' : 'إعادة المحاولة'}</PlatformButton>}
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
