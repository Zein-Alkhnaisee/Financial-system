import { useState, type ReactNode } from 'react';
import { Info, Repeat2, TriangleAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Amount, AmountInput, Button, DatePicker, TextField } from '@/ui';
import { compareAmounts, currencyLabel, subtractAmounts } from '@/utils';
import { MOCK_REQUESTS_TODAY } from '../mocks/adminRequests.mock.ts';
import type { AdminRequestRecord } from '../types/adminRequests.types.ts';

const CARD = 'flex flex-col gap-4 rounded-md border border-border bg-surface p-4 shadow-card sm:p-5';

function Badge({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-full bg-primary-soft px-3 py-0.5 text-xs/5 font-medium text-primary-text">
      {children}
    </span>
  );
}

function Tile({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <dt className="text-xs/5 text-text-muted">{label}</dt>
      <dd className="m-0 text-sm/5.5 font-semibold text-heading">{children}</dd>
    </div>
  );
}

interface CardProps {
  request: AdminRequestRecord;
  statusLabel: string;
  onApprove: () => void;
  onReject: () => void;
}

function ApproveRejectRow({
  approveLabel,
  rejectLabel,
  onApprove,
  onReject,
}: {
  approveLabel: string;
  rejectLabel: string;
  onApprove: () => void;
  onReject: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
      <Button onClick={onApprove}>{approveLabel}</Button>
      <Button variant="ghost" className="bg-danger-soft! text-danger!" onClick={onReject}>
        {rejectLabel}
      </Button>
    </div>
  );
}

/** 04.03 — طلب إعادة استثمار أرباح: بطاقة واحدة بمسار التحويل الداخلي من الأرباح إلى رأس المال */
export function ReinvestRequestCard({ request, statusLabel, onApprove, onReject }: CardProps) {
  const { t } = useTranslation();
  const k = 'adminRequests.detailsPage.reinvest';
  const unit = currencyLabel(request.currency);
  const pending = request.status === 'pending';

  return (
    <section className={CARD}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Badge>{statusLabel}</Badge>
        <Amount value={request.amount} currency={unit} tone="profit" size="xl" animate={false} />
      </div>

      <p className="m-0 flex items-start gap-2.5 rounded-sm bg-primary-soft px-4 py-3 text-sm/6 text-primary-text">
        <Info size={17} className="mt-1 shrink-0" aria-hidden="true" />
        {t(`${k}.note`)}
      </p>

      <dl className="m-0 grid grid-cols-1 items-center gap-3 rounded-sm bg-surface-2 px-4 py-3.5 sm:grid-cols-[1fr_auto_1fr_1fr]">
        <Tile label={t(`${k}.shareholder`)}>
          {request.shareholderName} <bdi dir="ltr">({request.accountNumber})</bdi>
        </Tile>
        <Repeat2 size={18} className="hidden text-text-muted sm:block" aria-hidden="true" />
        <Tile label={t(`${k}.from`)}>
          <Amount value={request.shareholderAvailableProfit} currency={unit} tone="profit" />
        </Tile>
        <Tile label={t(`${k}.to`)}>
          <Amount value={request.shareholderCapital} currency={unit} tone="capital" />
        </Tile>
      </dl>

      {pending ? (
        <ApproveRejectRow
          approveLabel={t(`${k}.approve`)}
          rejectLabel={t(`${k}.reject`)}
          onApprove={onApprove}
          onReject={onReject}
        />
      ) : (
        <p className="m-0 border-t border-border pt-4 text-sm/5.5 text-text-muted">
          {request.rejectionReason
            ? t('adminRequests.meta.rejectedReason', { reason: request.rejectionReason })
            : t('adminRequests.detailsPage.closed')}
        </p>
      )}
    </section>
  );
}

interface IncreaseProps extends CardProps {
  loading: boolean;
  onConfirmReceipt: (data: {
    receivedAmount: string;
    deliveredAt: string;
    reference: string;
  }) => void;
}

/** 04.04 — طلب زيادة رأس مال: ملخص الطلب ثم نموذج تأكيد الاستلام داخل الصفحة نفسها */
export function CapitalIncreaseRequestCard({
  request,
  statusLabel,
  loading,
  onApprove,
  onReject,
  onConfirmReceipt,
}: IncreaseProps) {
  const { t } = useTranslation();
  const k = 'adminRequests.detailsPage.increase';
  const unit = currencyLabel(request.currency);
  const awaiting = request.status === 'approved';

  return (
    <section className={CARD}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge>{statusLabel}</Badge>
          <span className="text-sm/5 text-text-muted">
            {request.shareholderName} <bdi dir="ltr">({request.accountNumber})</bdi>
          </span>
        </div>
        <Amount value={request.amount} currency={unit} tone="capital" size="xl" animate={false} />
      </div>

      <dl className="m-0 grid grid-cols-1 gap-3 rounded-sm bg-surface-2 px-4 py-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <Tile label={t(`${k}.requestedAmount`)}>
          <Amount value={request.amount} currency={unit} tone="capital" />
        </Tile>
        <Tile label={t(`${k}.currency`)}>
          <bdi dir="ltr">{unit}</bdi>
        </Tile>
        <Tile label={t(`${k}.method`)}>
          {request.deliveryMethod ? t(`adminRequests.deliveryMethods.${request.deliveryMethod}`) : '—'}
        </Tile>
        <Tile label={t(`${k}.receiptDeadline`)}>
          {request.receiptDeadline ? (
            <bdi dir="ltr" className="tabular-nums">
              {request.receiptDeadline}
            </bdi>
          ) : (
            '—'
          )}
        </Tile>
      </dl>

      {request.status === 'pending' && (
        <>
          <p className="m-0 flex items-start gap-2.5 rounded-sm bg-primary-soft px-4 py-3 text-sm/6 text-primary-text">
            <Info size={17} className="mt-1 shrink-0" aria-hidden="true" />
            {t(`${k}.pendingNote`)}
          </p>
          <ApproveRejectRow
            approveLabel={t(`${k}.approve`)}
            rejectLabel={t('adminRequests.rejectDialog.confirm')}
            onApprove={onApprove}
            onReject={onReject}
          />
        </>
      )}

      {awaiting && <ReceiptForm request={request} loading={loading} onSubmit={onConfirmReceipt} />}

      {request.status === 'completed' && (
        <p className="m-0 flex items-center gap-2 border-t border-border pt-4 text-sm/5.5 text-success">
          {t(`${k}.completedNote`, { amount: `${request.receivedAmount ?? request.amount} ${unit}` })}
        </p>
      )}
      {(request.status === 'rejected' || request.status === 'cancelled') && (
        <p className="m-0 border-t border-border pt-4 text-sm/5.5 text-text-muted">
          {request.rejectionReason
            ? t('adminRequests.meta.rejectedReason', { reason: request.rejectionReason })
            : t('adminRequests.detailsPage.closed')}
        </p>
      )}
    </section>
  );
}

function ReceiptForm({
  request,
  loading,
  onSubmit,
}: {
  request: AdminRequestRecord;
  loading: boolean;
  onSubmit: IncreaseProps['onConfirmReceipt'];
}) {
  const { t } = useTranslation();
  const k = 'adminRequests.detailsPage.increase';
  const unit = currencyLabel(request.currency);
  const [received, setReceived] = useState(request.amount);
  const [date, setDate] = useState(MOCK_REQUESTS_TODAY);
  const [reference, setReference] = useState('');
  const [errors, setErrors] = useState<{ amount?: string; reference?: string; date?: string }>({});

  const order = received ? compareAmounts(received, request.amount) : 0;
  const diff =
    order < 0
      ? subtractAmounts(request.amount, received)
      : order > 0
        ? subtractAmounts(received, request.amount)
        : null;

  function submit() {
    const next: typeof errors = {};
    if (!received || compareAmounts(received, '0.00') <= 0) next.amount = t(`${k}.amountError`);
    if (!reference.trim()) next.reference = t('adminRequests.deliveryDialog.referenceError');
    if (!date) next.date = t('adminRequests.deliveryDialog.dateError');
    setErrors(next);
    if (next.amount || next.reference || next.date) return;
    onSubmit({ receivedAmount: received, deliveredAt: date, reference: reference.trim() });
  }

  return (
    <form
      className="flex flex-col gap-4 border-t border-border pt-5"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <h2 className="m-0 text-base/6 font-semibold text-heading">{t(`${k}.formTitle`)}</h2>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <AmountInput
          id="increase-received"
          label={t(`${k}.receivedAmount`)}
          currency={unit}
          value={received}
          error={errors.amount}
          onValueChange={(v) => {
            setReceived(v);
            if (errors.amount) setErrors((p) => ({ ...p, amount: undefined }));
          }}
          required
        />
        <DatePicker
          id="increase-date"
          label={t(`${k}.receivedDate`)}
          value={date}
          error={errors.date}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setDate(e.target.value)}
          required
        />
        <TextField
          id="increase-reference"
          label={t(`${k}.transferRef`)}
          placeholder={t(`${k}.transferRefPlaceholder`)}
          dir="ltr"
          value={reference}
          error={errors.reference}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
            setReference(e.target.value);
            if (errors.reference) setErrors((p) => ({ ...p, reference: undefined }));
          }}
          required
        />
      </div>

      {diff && (
        <p
          role="status"
          className="m-0 flex items-start gap-2.5 rounded-sm border border-warning/40 bg-warning-soft px-4 py-3 text-sm/6 text-warning"
        >
          <TriangleAlert size={17} className="mt-1 shrink-0" aria-hidden="true" />
          <span>
            <strong className="font-semibold">{t(`${k}.differenceTitle`)}: </strong>
            {t(order < 0 ? `${k}.differenceLess` : `${k}.differenceMore`, {
              diff: `${diff} ${unit}`,
            })}
          </span>
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant="accent" loading={loading}>
          {t(`${k}.confirm`)}
        </Button>
        <span className="text-xs/5 text-text-muted">{t(`${k}.hint`)}</span>
      </div>
    </form>
  );
}
