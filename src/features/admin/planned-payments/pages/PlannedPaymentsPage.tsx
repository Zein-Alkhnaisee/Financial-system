import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { AsyncState } from '@/components';
import { PATHS } from '@/configs/paths';
import { PERM } from '@/configs/permissions';
import { useCan } from '@/hooks/useCan';
import { useHeaderActions, useHeaderMeta } from '@/layouts/DashboardLayout';
import { useAuthStore } from '@/store/authStore';
import { Alert, AmountInput, Button, ConfirmDialog, ResponsiveDataTable, TextField, Toast, Amount } from '@/ui';
import {
  getPaymentsNeedingReview,
  getPlannedPaymentsSettings,
  resolvePlannedPayment,
  updateDailyLimit,
} from '../services/plannedPaymentsApi.ts';
import type { PlannedPayment } from '../types/plannedPayments.types.ts';

const CARD = 'rounded-md border border-border bg-surface p-4 shadow-card sm:p-5';

/** 07.02 — إدارة المدفوعات المخطط لها (مؤقت): تصميم مبدئي بانتظار اعتماد مورد الدفع */
export function PlannedPaymentsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const can = useCan();
  const canProcess = can(PERM.requestsProcess);
  const actor = useAuthStore((s) => s.user?.name) ?? '';

  const [target, setTarget] = useState<PlannedPayment | null>(null);
  const [limitDraft, setLimitDraft] = useState<string | null>(null);
  const [toast, setToast] = useState<{ tone: 'success' | 'danger'; message: string } | null>(null);

  const payments = useQuery({ queryKey: ['admin', 'planned-payments', 'review'], queryFn: getPaymentsNeedingReview, enabled: canProcess });
  const settings = useQuery({ queryKey: ['admin', 'planned-payments', 'settings'], queryFn: getPlannedPaymentsSettings, enabled: canProcess });

  const resolve = useMutation({
    mutationFn: (p: PlannedPayment) => resolvePlannedPayment(p.id, actor),
    onSuccess: (p) => {
      setTarget(null);
      void queryClient.invalidateQueries({ queryKey: ['admin', 'planned-payments', 'review'] });
      setToast({ tone: 'success', message: `تمت معالجة الدفعة ${p.reference}.` });
    },
    onError: (err: Error) => {
      setTarget(null);
      setToast({
        tone: 'danger',
        message: err.message === 'SAME_ACTOR' ? 'لا يمكنك الموافقة على دفعة أنشأتها بنفسك. يلزم أدمن آخر.' : 'تعذّرت معالجة الدفعة.',
      });
    },
  });

  const saveLimit = useMutation({
    mutationFn: updateDailyLimit,
    onSuccess: () => {
      setLimitDraft(null);
      void queryClient.invalidateQueries({ queryKey: ['admin', 'planned-payments', 'settings'] });
      setToast({ tone: 'success', message: 'تم حفظ الحد اليومي.' });
    },
    onError: () => setToast({ tone: 'danger', message: 'أدخل حدًا يوميًا أكبر من صفر.' }),
  });

  useHeaderMeta({
    title: 'إدارة المدفوعات المخطط لها',
    breadcrumb: [
      { label: 'الرئيسية', href: `#${PATHS.admin.home}` },
      { label: 'الطلبات', href: `#${PATHS.admin.requests}` },
      { label: 'المدفوعات المخطط لها' },
    ],
  });
  const headerBadge = useMemo(
    () => (
      <span className="rounded-full bg-warning-soft px-3 py-1 text-xs/5 font-medium text-warning">
        تصميم مبدئي بانتظار اعتماد مورد الدفع
      </span>
    ),
    [],
  );
  useHeaderActions(headerBadge);

  if (!canProcess) {
    return (
      <Alert
        tone="warning"
        title="ليس لديك صلاحية معالجة الطلبات"
        action={<Button variant="secondary" size="sm" onClick={() => navigate(PATHS.admin.home)}>الرئيسية</Button>}
      >
        هذه الشاشة متاحة لمن يملك صلاحية معالجة الطلبات.
      </Alert>
    );
  }

  const limit = limitDraft ?? settings.data?.dailyLimit ?? '';
  const isUnmatched = target?.status === 'unmatched';

  return (
    <div className="flex flex-col gap-5">
      <section className={CARD} aria-label="إعدادات المدفوعات المخطط لها">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-[2fr_1fr_auto] md:items-end">
          <TextField id="pp-provider" label="مورد الدفع المعتمد (مؤقت)" value={settings.data?.providerLabel ?? '…'} readOnly />
          <AmountInput
            id="pp-limit"
            label="الحد اليومي (USD)"
            currency="USD"
            value={limit}
            onValueChange={setLimitDraft}
          />
          <Button
            variant="secondary"
            loading={saveLimit.isPending}
            disabled={limitDraft === null || limitDraft === settings.data?.dailyLimit}
            onClick={() => saveLimit.mutate(limit)}
          >
            حفظ الحد
          </Button>
        </div>
      </section>

      <section className={CARD}>
        <h2 className="m-0 mb-3 text-base/6 font-semibold text-heading">دفعات تتطلب مراجعة يدوية ومطابقة</h2>
        <AsyncState
          isLoading={payments.isLoading}
          isError={payments.isError}
          isEmpty={payments.data?.length === 0}
          onRetry={() => void payments.refetch()}
          empty={{ title: 'لا توجد دفعات تتطلب مراجعة', description: 'كل الدفعات المخطط لها مطابقة ومعتمدة.' }}
        >
          <ResponsiveDataTable
            rows={payments.data ?? []}
            primaryKey="reference"
            columns={[
              { key: 'reference', label: 'المرجع', render: (r: PlannedPayment) => <bdi dir="ltr" className="font-medium text-primary-text tabular-nums">{r.reference}</bdi> },
              { key: 'shareholder', label: 'المساهم', render: (r: PlannedPayment) => r.shareholderName },
              { key: 'amount', label: 'المبلغ', render: (r: PlannedPayment) => <Amount value={r.amount} currency="USD" tone="capital" /> },
              {
                key: 'status',
                label: 'الحالة',
                render: (r: PlannedPayment) =>
                  r.status === 'unmatched' ? (
                    <span className="rounded-full bg-danger-soft px-2.5 py-0.5 text-xs/5 font-medium text-danger">حالة غير مصنفة — بانتظار المطابقة</span>
                  ) : (
                    <span className="rounded-full bg-warning-soft px-2.5 py-0.5 text-xs/5 font-medium text-warning">بانتظار موافقة أدمن آخر</span>
                  ),
              },
              {
                key: 'action',
                label: 'الإجراء المسموح',
                align: 'end' as const,
                render: (r: PlannedPayment) => {
                  const unmatched = r.status === 'unmatched';
                  const blocked = !unmatched && r.createdBy === actor;
                  return (
                    <Button
                      size="sm"
                      variant={unmatched ? 'secondary' : 'primary'}
                      disabled={blocked}
                      title={blocked ? 'لا يمكن الموافقة على دفعة أنشأتها بنفسك' : undefined}
                      onClick={() => setTarget(r)}
                    >
                      {unmatched ? 'مطابقة يدوية مع كشف المورد' : 'موافقة ثانية والتحقق'}
                    </Button>
                  );
                },
              },
            ]}
          />
        </AsyncState>
      </section>

      {target && (
        <ConfirmDialog
          open
          id="resolve-planned-payment"
          title={isUnmatched ? `مطابقة الدفعة ${target.reference} يدويًا؟` : `الموافقة الثانية على الدفعة ${target.reference}؟`}
          amount={target.amount}
          currency="USD"
          amountLabel="مبلغ الدفعة"
          amountTone="capital"
          confirmLabel={isUnmatched ? 'تأكيد المطابقة' : 'تأكيد الموافقة'}
          cancelLabel="إلغاء"
          loading={resolve.isPending}
          onCancel={() => setTarget(null)}
          onConfirm={() => resolve.mutate(target)}
        >
          <p className="m-0 text-sm/5.5 text-text-muted">
            {isUnmatched
              ? `ستُطابَق الدفعة الخاصة بـ ${target.shareholderName} مع كشف المورد، وتُسجَّل العملية في سجل التدقيق.`
              : `ستعتمد الدفعة الخاصة بـ ${target.shareholderName} بعد موافقتك الثانية، ولا يمكن التراجع بعد الاعتماد.`}
          </p>
        </ConfirmDialog>
      )}

      {toast && (
        <div className="fixed inset-x-4 bottom-4 z-(--z-toast) sm:inset-x-auto sm:bottom-6 sm:end-6">
          <Toast tone={toast.tone} message={toast.message} onClose={() => setToast(null)} />
        </div>
      )}
    </div>
  );
}
