import { useMemo, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import { AsyncState } from '@/components';
import { PATHS } from '@/configs/paths';
import { PERM } from '@/configs/permissions';
import { useCan } from '@/hooks/useCan';
import { useHeaderActions, useHeaderMeta } from '@/layouts/DashboardLayout';
import { Alert, Amount, Button, Toast } from '@/ui';
import { currencyLabel, subtractAmounts } from '@/utils';
import {
  ApproveRequestDialog,
  ConfirmDeliveryDialog,
  RejectRequestDialog,
} from '../components/RequestActionDialogs.tsx';
import { CapitalIncreaseRequestCard, ReinvestRequestCard } from '../components/RequestTypeCards.tsx';
import { ShortenGracePanel } from '../components/ShortenGracePanel.tsx';
import { createIdempotencyKey, useAdminRequests } from '../hooks/useAdminRequests.ts';
import { DEFAULT_GRACE_DAYS } from '../mocks/adminRequests.mock.ts';
import {
  isAwaitingReceipt,
  isCapitalInGrace,
  isOpenRequestStatus,
  isReadyForDelivery,
} from '../services/adminRequestsApi.ts';
import type { AdminRequestRecord } from '../types/adminRequests.types.ts';

const CARD = 'flex flex-col gap-4 rounded-md border border-border bg-surface p-4 shadow-card sm:p-5';

type DialogKind = 'approve' | 'reject' | 'deliver' | null;

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-xs/5 text-text-muted">{label}</dt>
      <dd className="m-0 text-sm/5.5 font-semibold text-heading">{children}</dd>
    </div>
  );
}

/** تفاصيل طلب واحد (04.01 سحب ربح، 04.02 سحب رأس مال، وبقية الأنواع على التخطيط نفسه) */
export function RequestDetailsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const can = useCan();
  const { requestId } = useParams();
  const canProcess = can(PERM.requestsProcess);

  // TODO: GET /admin/requests/:id
  const { query, approveMutation, rejectMutation, deliverMutation, shortenMutation } =
    useAdminRequests(canProcess);
  const request = query.data?.find((r) => r.id === requestId);

  const [dialog, setDialog] = useState<DialogKind>(null);
  const [shortening, setShortening] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const title = request
    ? t('adminRequests.detailsPage.title', {
        type: t(`adminRequests.types.${request.type}`),
        reference: request.reference,
      })
    : t('adminRequests.detailsPage.fallbackTitle');

  useHeaderMeta({
    title,
    breadcrumb: [
      { label: t('nav.home'), href: `#${PATHS.admin.home}` },
      { label: t('nav.admin-requests'), href: `#${PATHS.admin.requests}` },
      ...(request ? [{ label: request.reference }] : []),
    ],
  });

  const back = useMemo(
    () => (
      <Button variant="secondary" size="sm" onClick={() => navigate(PATHS.admin.requests)}>
        {t('adminRequests.detailsPage.back')}
      </Button>
    ),
    [navigate, t],
  );
  const hasHeaderSlot = useHeaderActions(back);

  if (!canProcess) {
    return (
      <Alert tone="warning" title={t('adminRequests.guard.title')}>
        {t('adminRequests.guard.body')}
      </Alert>
    );
  }

  const done = (message: string) => {
    setDialog(null);
    setShortening(false);
    setToast(message);
  };

  return (
    <div className="flex flex-col gap-5">
      {!hasHeaderSlot && <div>{back}</div>}
      <AsyncState
        isLoading={query.isLoading}
        isError={query.isError}
        isEmpty={!request}
        onRetry={() => void query.refetch()}
        errorTitle={t('adminRequests.error.title')}
        errorMessage={t('adminRequests.error.body')}
        empty={{ title: t('adminRequests.detailsPage.notFound') }}
      >
        {request && (
          <RequestBody
            request={request}
            onDialog={setDialog}
            receiptLoading={deliverMutation.isPending}
            onConfirmReceipt={async (data) => {
              await deliverMutation.mutateAsync({
                requestId: request.id,
                method: request.deliveryMethod ?? 'bank_transfer',
                reference: data.reference,
                deliveredAt: data.deliveredAt,
                receivedAmount: data.receivedAmount,
                idempotencyKey: createIdempotencyKey(),
              });
              done(t('adminRequests.receiptDialog.toast', { reference: request.reference }));
            }}
            shortening={shortening}
            onToggleShorten={() => setShortening((open) => !open)}
          >
            {shortening && isCapitalInGrace(request) && (
              <ShortenGracePanel
                request={request}
                loading={shortenMutation.isPending}
                onSave={async (newDueDate, reason) => {
                  const updated = await shortenMutation.mutateAsync({
                    requestId: request.id,
                    newDueDate,
                    reason,
                    idempotencyKey: createIdempotencyKey(),
                  });
                  done(
                    updated.status === 'ready'
                      ? t('adminRequests.shortenDialog.toastReady', { reference: request.reference })
                      : t('adminRequests.shortenDialog.toast', {
                          reference: request.reference,
                          date: newDueDate,
                        }),
                  );
                }}
              />
            )}
          </RequestBody>
        )}
      </AsyncState>

      <ApproveRequestDialog
        key={dialog === 'approve' ? 'approve' : 'approve-closed'}
        request={dialog === 'approve' ? (request ?? null) : null}
        loading={approveMutation.isPending}
        onCancel={() => setDialog(null)}
        onConfirm={async (req) => {
          await approveMutation.mutateAsync({
            requestId: req.id,
            idempotencyKey: createIdempotencyKey(),
          });
          done(
            t(
              req.type === 'reinvest'
                ? 'adminRequests.approveDialog.toastReinvest'
                : 'adminRequests.approveDialog.toast',
              { reference: req.reference },
            ),
          );
        }}
      />
      <RejectRequestDialog
        key={dialog === 'reject' ? 'reject' : 'reject-closed'}
        request={dialog === 'reject' ? (request ?? null) : null}
        loading={rejectMutation.isPending}
        onCancel={() => setDialog(null)}
        onConfirm={async (req, reason) => {
          await rejectMutation.mutateAsync({
            requestId: req.id,
            reason,
            idempotencyKey: createIdempotencyKey(),
          });
          done(t('adminRequests.rejectDialog.toast', { reference: req.reference }));
        }}
      />
      <ConfirmDeliveryDialog
        key={dialog === 'deliver' ? 'deliver' : 'deliver-closed'}
        request={dialog === 'deliver' ? (request ?? null) : null}
        loading={deliverMutation.isPending}
        onCancel={() => setDialog(null)}
        onConfirm={async ({ request: req, ...data }) => {
          await deliverMutation.mutateAsync({
            requestId: req.id,
            ...data,
            idempotencyKey: createIdempotencyKey(),
          });
          done(
            t(
              req.type === 'capital_increase'
                ? 'adminRequests.receiptDialog.toast'
                : 'adminRequests.deliveryDialog.toast',
              { reference: req.reference },
            ),
          );
        }}
      />

      {toast && (
        <div className="fixed inset-x-4 bottom-4 z-(--z-toast) sm:inset-x-auto sm:bottom-6 sm:end-6">
          <Toast tone="success" message={toast} onClose={() => setToast(null)} />
        </div>
      )}
    </div>
  );
}

function RequestBody({
  request,
  onDialog,
  shortening,
  onToggleShorten,
  receiptLoading,
  onConfirmReceipt,
  children,
}: {
  request: AdminRequestRecord;
  onDialog: (kind: DialogKind) => void;
  receiptLoading: boolean;
  onConfirmReceipt: (data: { receivedAmount: string; deliveredAt: string; reference: string }) => void;
  shortening: boolean;
  onToggleShorten: () => void;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const unit = currencyLabel(request.currency);
  const isCapital = request.type === 'capital_withdrawal';
  const isProfit = request.type === 'profit_withdrawal';
  const open = isOpenRequestStatus(request.status);
  const reserved = open ? request.amount : '0.00';
  const statusLabel =
    isCapital && request.status === 'approved'
      ? t('adminRequests.detailsPage.awaitingDue')
      : isAwaitingReceipt(request)
        ? t('adminRequests.meta.awaitingReceipt')
        : t(`adminRequests.statuses.${request.status}`);

  const badge = (
    <span className="rounded-full bg-primary-soft px-3 py-0.5 text-xs/5 font-medium text-primary-text">
      {statusLabel}
    </span>
  );

  const actions = (
    <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
      {request.status === 'pending' && (
        <>
          <Button onClick={() => onDialog('approve')}>
            {t('adminRequests.detailsPage.approve')}
          </Button>
          <Button
            variant="ghost"
            className="bg-danger-soft! text-danger!"
            onClick={() => onDialog('reject')}
          >
            {t('adminRequests.rejectDialog.confirm')}
          </Button>
        </>
      )}
      {isCapitalInGrace(request) && (
        <>
          <Button disabled>{t('adminRequests.detailsPage.deliverBeforeDue')}</Button>
          <Button
            variant="ghost"
            className="bg-warning-soft! text-warning!"
            aria-expanded={shortening}
            onClick={onToggleShorten}
          >
            {t('adminRequests.detailsPage.shorten')}
          </Button>
        </>
      )}
      {(isReadyForDelivery(request) || isAwaitingReceipt(request)) && (
        <Button variant="accent" onClick={() => onDialog('deliver')}>
          {t(
            isAwaitingReceipt(request)
              ? 'adminRequests.actions.confirmReceipt'
              : 'adminRequests.actions.confirmDelivery',
          )}
        </Button>
      )}
      {!open && (
        <span className="text-sm/5.5 text-text-muted">
          {request.rejectionReason
            ? t('adminRequests.meta.rejectedReason', { reason: request.rejectionReason })
            : t('adminRequests.detailsPage.closed')}
        </span>
      )}
    </div>
  );

  const amount = (
    <Amount
      value={request.amount}
      currency={unit}
      tone={isCapital || request.type === 'capital_increase' ? 'capital' : 'profit'}
      size="xl"
      animate={false}
    />
  );

  if (request.type === 'reinvest') {
    return (
      <ReinvestRequestCard
        request={request}
        statusLabel={statusLabel}
        onApprove={() => onDialog('approve')}
        onReject={() => onDialog('reject')}
      />
    );
  }

  if (request.type === 'capital_increase') {
    return (
      <CapitalIncreaseRequestCard
        request={request}
        statusLabel={statusLabel}
        loading={receiptLoading}
        onApprove={() => onDialog('approve')}
        onReject={() => onDialog('reject')}
        onConfirmReceipt={onConfirmReceipt}
      />
    );
  }

  if (isCapital) {
    return (
      <section className={CARD}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {badge}
            <span className="text-sm/5 text-text-muted">
              {request.shareholderName} <bdi dir="ltr">({request.accountNumber})</bdi>
            </span>
          </div>
          {amount}
        </div>
        <dl className="m-0 grid grid-cols-1 gap-3 rounded-sm bg-surface-2 px-4 py-3.5 sm:grid-cols-3">
          <Field label={t('adminRequests.detailsPage.noticePeriod')}>
            {t('adminRequests.detailsPage.days', { total: DEFAULT_GRACE_DAYS })}
          </Field>
          <Field label={t('adminRequests.detailsPage.dueDate')}>
            {request.dueDate ? (
              <bdi dir="ltr" className="text-primary-text tabular-nums">
                {request.dueDate}
              </bdi>
            ) : (
              '—'
            )}
          </Field>
          <Field label={t('adminRequests.detailsPage.daysLeft')}>
            <span className="text-warning">
              {request.dueDate
                ? t('adminRequests.detailsPage.days', { total: request.daysRemaining ?? 0 })
                : '—'}
            </span>
          </Field>
        </dl>
        {open && (
          <p className="m-0 rounded-sm bg-primary-soft px-4 py-3 text-sm/6 text-primary-text">
            {t('adminRequests.detailsPage.capitalNote')}
          </p>
        )}
        {actions}
        {children}
      </section>
    );
  }

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <section className={CARD}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {badge}
            <bdi dir="ltr" className="text-sm/5 text-text-muted tabular-nums">
              {request.createdAt}
            </bdi>
          </div>
          {amount}
        </div>
        <dl className="m-0 grid grid-cols-1 gap-3 rounded-sm bg-surface-2 px-4 py-3.5 sm:grid-cols-3">
          <Field label={t('adminRequests.columns.shareholder')}>
            {request.shareholderName} <bdi dir="ltr">({request.accountNumber})</bdi>
          </Field>
          <Field label={t('adminRequests.detailsPage.type')}>
            {t(`adminRequests.types.${request.type}`)}
          </Field>
          <Field label={t('adminRequests.detailsPage.currency')}>
            <bdi dir="ltr">{unit}</bdi>
          </Field>
          {isProfit ? (
            <>
              <Field label={t('adminRequests.detailsPage.totalProfit')}>
                <Amount value={request.shareholderAvailableProfit} currency={unit} tone="profit" />
              </Field>
              <Field label={t('adminRequests.detailsPage.reservedProfit')}>
                <Amount value={reserved} currency={unit} tone="warning" />
              </Field>
              <Field label={t('adminRequests.detailsPage.availableProfit')}>
                <Amount
                  value={subtractAmounts(request.shareholderAvailableProfit, reserved)}
                  currency={unit}
                />
              </Field>
            </>
          ) : (
            <Field label={t('adminRequests.detailsPage.currentCapital')}>
              <Amount value={request.shareholderCapital} currency={unit} tone="capital" />
            </Field>
          )}
        </dl>
        {actions}
        <p className="m-0 text-xs/5 text-primary-text">
          {t('adminRequests.detailsPage.currentStatus', { status: statusLabel })}
        </p>
      </section>

      <section className={CARD}>
        <h2 className="m-0 text-base/6 font-semibold text-heading">
          {t('adminRequests.detailsPage.timeline')}
        </h2>
        <ol className="m-0 flex list-none flex-col gap-3 p-0 text-sm/5.5">
          <li className="flex gap-2.5">
            <span aria-hidden="true" className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" />
            <span className="flex flex-col">
              <span className="text-heading">{t('adminRequests.detailsPage.submitted')}</span>
              <bdi dir="ltr" className="w-fit text-xs/5 text-text-muted tabular-nums">
                {request.createdAt}
              </bdi>
            </span>
          </li>
          {open && isProfit && (
            <li className="flex gap-2.5">
              <span aria-hidden="true" className="mt-1.5 size-2 shrink-0 rounded-full bg-warning" />
              <span className="flex flex-col">
                <span className="text-heading">
                  {t('adminRequests.detailsPage.reservedStep')}{' '}
                  <Amount value={request.amount} currency={unit} />
                </span>
                <span className="text-xs/5 text-text-muted">
                  {t('adminRequests.detailsPage.reservedHint')}
                </span>
              </span>
            </li>
          )}
          {!open && (
            <li className="flex gap-2.5">
              <span aria-hidden="true" className="mt-1.5 size-2 shrink-0 rounded-full bg-success" />
              <span className="text-heading">{statusLabel}</span>
            </li>
          )}
        </ol>
      </section>
    </div>
  );
}
