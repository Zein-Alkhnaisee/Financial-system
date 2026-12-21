import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Amount,
  ConfirmDialog,
  DatePicker,
  FormDialog,
  Select,
  TextField,
  Textarea,
  formatAmount,
} from '@/ui';
import { addAmounts } from '@/features/shareholder/requests/utils/moneyMath';
import { currencyLabel } from '@/utils';
import { DEFAULT_GRACE_DAYS, MOCK_REQUESTS_TODAY } from '../mocks/adminRequests.mock.ts';
import { addDaysIso } from '../services/adminRequestsApi.ts';
import type {
  AdminDeliveryMethod,
  AdminRequestRecord,
} from '../types/adminRequests.types.ts';

interface ApproveRequestDialogProps {
  request: AdminRequestRecord | null;
  loading: boolean;
  onCancel: () => void;
  onConfirm: (request: AdminRequestRecord) => void;
}

/** نافذة تأكيد الموافقة على الطلب باستخدام ConfirmDialog وبنقاط مخصصة حسب النوع */
export function ApproveRequestDialog({
  request,
  loading,
  onCancel,
  onConfirm,
}: ApproveRequestDialogProps) {
  const { t } = useTranslation();
  if (!request) return null;

  const dueDate = addDaysIso(MOCK_REQUESTS_TODAY, DEFAULT_GRACE_DAYS);
  const unit = currencyLabel(request.currency);
  const isCapital = request.type === 'capital_withdrawal';
  const isReinvest = request.type === 'reinvest';
  const capitalBefore = formatAmount(request.shareholderCapital).text;
  const capitalAfter = formatAmount(
    isReinvest ? addAmounts(request.shareholderCapital, request.amount) : request.shareholderCapital,
  ).text;

  const points = t(`adminRequests.approveDialog.points.${request.type}`, {
    returnObjects: true,
    days: DEFAULT_GRACE_DAYS,
    dueDate,
    before: capitalBefore,
    after: capitalAfter,
  }) as string[];

  const isIncrease = request.type === 'capital_increase';
  const titleKey = isIncrease
    ? 'titleIncrease'
    : isCapital
    ? 'titleCapital'
    : isReinvest
      ? 'titleReinvest'
      : 'titleProfit';

  return (
    <ConfirmDialog
      open
      id="approve-admin-request"
      title={t(`adminRequests.approveDialog.${titleKey}`, { name: request.shareholderName })}
      amount={request.amount}
      currency={unit}
      amountLabel={
        isReinvest
          ? t('adminRequests.approveDialog.reinvestAmountLabel')
          : t('adminRequests.approveDialog.amountLabel')
      }
      amountTone={isCapital || isIncrease ? 'capital' : 'profit'}
      confirmLabel={t('adminRequests.approveDialog.confirm')}
      cancelLabel={t('common.cancel')}
      loading={loading}
      onCancel={onCancel}
      onConfirm={() => onConfirm(request)}
    >
      <ul className="m-0 flex list-disc flex-col gap-1.5 ps-5 text-sm/5.5 text-text-muted">
        {points.map((point) => (
          <li key={point}>{point}</li>
        ))}
      </ul>
    </ConfirmDialog>
  );
}

interface RejectRequestDialogProps {
  request: AdminRequestRecord | null;
  loading: boolean;
  onCancel: () => void;
  onConfirm: (request: AdminRequestRecord, reason: string) => void;
}

/** نافذة رفض الطلب باستخدام FormDialog مع سبب إلزامي (حد 300 حرف) يصل للمساهم في التطبيق */
export function RejectRequestDialog({
  request,
  loading,
  onCancel,
  onConfirm,
}: RejectRequestDialogProps) {
  const { t } = useTranslation();
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | undefined>();

  if (!request) return null;

  const handleSubmit = () => {
    const trimmed = reason.trim();
    if (!trimmed) {
      setError(t('adminRequests.rejectDialog.reasonError'));
      return;
    }
    setError(undefined);
    onConfirm(request, trimmed);
  };

  return (
    <FormDialog
      open
      id="reject-admin-request"
      title={t('adminRequests.rejectDialog.title', {
        type: t(`adminRequests.types.${request.type}`),
        name: request.shareholderName,
      })}
      description={t('adminRequests.rejectDialog.description')}
      submitLabel={t('adminRequests.rejectDialog.confirm')}
      cancelLabel={t('common.cancel')}
      loading={loading}
      onCancel={onCancel}
      onSubmit={handleSubmit}
    >
      <Textarea
        id="reject-request-reason"
        label={t('adminRequests.rejectDialog.reasonLabel')}
        hint={t('adminRequests.rejectDialog.reasonHint')}
        error={error}
        rows={4}
        maxLength={300}
        value={reason}
        onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => {
          setReason(e.target.value);
          if (error) setError(undefined);
        }}
        required
      />
    </FormDialog>
  );
}

interface ConfirmDeliveryDialogProps {
  request: AdminRequestRecord | null;
  loading: boolean;
  onCancel: () => void;
  onConfirm: (data: {
    request: AdminRequestRecord;
    method: AdminDeliveryMethod;
    reference: string;
    deliveredAt: string;
    note?: string;
  }) => void;
}

/** نافذة تأكيد التسليم باستخدام FormDialog: طريقة التسليم، الرقم المرجعي الإلزامي، وتاريخ التسليم */
export function ConfirmDeliveryDialog({
  request,
  loading,
  onCancel,
  onConfirm,
}: ConfirmDeliveryDialogProps) {
  const { t } = useTranslation();
  const [method, setMethod] = useState<AdminDeliveryMethod>(
    request?.deliveryMethod ?? 'cash_office',
  );
  const [reference, setReference] = useState('');
  const [deliveredAt, setDeliveredAt] = useState(MOCK_REQUESTS_TODAY);
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<{ reference?: string; deliveredAt?: string }>({});

  if (!request) return null;

  const unit = currencyLabel(request.currency);
  const isIncrease = request.type === 'capital_increase';
  const isCapital = request.type === 'capital_withdrawal' || isIncrease;
  // زيادة رأس المال استلام من المساهم لا تسليم له، فنصوصها مختلفة
  const texts = isIncrease ? 'adminRequests.receiptDialog' : 'adminRequests.deliveryDialog';

  const handleSubmit = () => {
    const nextErrors: { reference?: string; deliveredAt?: string } = {};
    if (!reference.trim()) nextErrors.reference = t('adminRequests.deliveryDialog.referenceError');
    if (!deliveredAt) nextErrors.deliveredAt = t('adminRequests.deliveryDialog.dateError');
    setErrors(nextErrors);
    if (nextErrors.reference || nextErrors.deliveredAt) return;

    onConfirm({
      request,
      method,
      reference: reference.trim(),
      deliveredAt,
      note: note.trim() || undefined,
    });
  };

  return (
    <FormDialog
      open
      id="confirm-delivery-request"
      title={t(`${texts}.title`, {
        type: t(`adminRequests.types.${request.type}`),
        name: request.shareholderName,
      })}
      description={t(`${texts}.description`)}
      submitLabel={t(`${texts}.confirm`)}
      cancelLabel={t('common.cancel')}
      loading={loading}
      onCancel={onCancel}
      onSubmit={handleSubmit}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-sm bg-surface-2 px-4 py-3">
        <span className="text-sm/5 text-text-muted">
          {t(`${texts}.amountLabel`)}
        </span>
        <Amount
          value={request.amount}
          currency={unit}
          tone={isCapital ? 'capital' : 'profit'}
          size="lg"
        />
      </div>

      <Select
        id="delivery-method"
        label={t('adminRequests.deliveryDialog.methodLabel')}
        value={method}
        onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
          setMethod(e.target.value as AdminDeliveryMethod)
        }
        options={[
          { value: 'cash_office', label: t('adminRequests.deliveryMethods.cash_office') },
          { value: 'bank_transfer', label: t('adminRequests.deliveryMethods.bank_transfer') },
          { value: 'company_transfer', label: t('adminRequests.deliveryMethods.company_transfer') },
        ]}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <TextField
          id="delivery-reference"
          label={t('adminRequests.deliveryDialog.referenceLabel')}
          placeholder={t('adminRequests.deliveryDialog.referencePlaceholder')}
          dir="ltr"
          value={reference}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
            setReference(e.target.value);
            if (errors.reference) setErrors((prev) => ({ ...prev, reference: undefined }));
          }}
          error={errors.reference}
          required
          autoFocus
        />

        <DatePicker
          id="delivery-date"
          label={t('adminRequests.deliveryDialog.dateLabel')}
          value={deliveredAt}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
            setDeliveredAt(e.target.value);
            if (errors.deliveredAt) setErrors((prev) => ({ ...prev, deliveredAt: undefined }));
          }}
          error={errors.deliveredAt}
          required
        />
      </div>

      <Textarea
        id="delivery-note"
        label={t('adminRequests.deliveryDialog.noteLabel')}
        placeholder={t('adminRequests.deliveryDialog.notePlaceholder')}
        rows={2}
        maxLength={200}
        value={note}
        onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setNote(e.target.value)}
      />
    </FormDialog>
  );
}

interface ShortenGraceDialogProps {
  request: AdminRequestRecord | null;
  loading: boolean;
  onCancel: () => void;
  onConfirm: (data: {
    request: AdminRequestRecord;
    newDueDate: string;
    reason: string;
  }) => void;
}

/** نافذة تقصير مهلة سحب رأس المال باستخدام FormDialog مع تاريخ جديد أسبق وسبب إلزامي (حد 200 حرف) */
export function ShortenGraceDialog({
  request,
  loading,
  onCancel,
  onConfirm,
}: ShortenGraceDialogProps) {
  const { t } = useTranslation();
  const currentDue = request?.dueDate ?? addDaysIso(MOCK_REQUESTS_TODAY, DEFAULT_GRACE_DAYS);
  const [newDueDate, setNewDueDate] = useState(MOCK_REQUESTS_TODAY);
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<{ newDueDate?: string; reason?: string }>({});

  if (!request) return null;

  const unit = currencyLabel(request.currency);
  const daysRemaining = request.daysRemaining ?? 0;
  const daysSuffix =
    daysRemaining === 1
      ? t('adminRequests.shortenDialog.daysLeftOneSuffix')
      : daysRemaining === 2
        ? t('adminRequests.shortenDialog.daysLeftTwoSuffix')
        : t('adminRequests.shortenDialog.daysLeftSuffix', { days: daysRemaining });

  const handleSubmit = () => {
    const nextErrors: { newDueDate?: string; reason?: string } = {};
    if (!newDueDate || newDueDate >= currentDue) {
      nextErrors.newDueDate = t('adminRequests.shortenDialog.newDateError', { currentDue });
    }
    if (!reason.trim()) {
      nextErrors.reason = t('adminRequests.shortenDialog.reasonError');
    }
    setErrors(nextErrors);
    if (nextErrors.newDueDate || nextErrors.reason) return;

    onConfirm({
      request,
      newDueDate,
      reason: reason.trim(),
    });
  };

  return (
    <FormDialog
      open
      id="shorten-grace-request"
      title={t('adminRequests.shortenDialog.title', { name: request.shareholderName })}
      description={t('adminRequests.shortenDialog.description')}
      submitLabel={t('adminRequests.shortenDialog.confirm')}
      cancelLabel={t('common.cancel')}
      loading={loading}
      onCancel={onCancel}
      onSubmit={handleSubmit}
    >
      <dl className="m-0 flex flex-col gap-1.5 rounded-sm bg-surface-2 px-4 py-3 text-xs/5">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
          <dt className="min-w-24 text-text-muted">{t('adminRequests.shortenDialog.amountLabel')}</dt>
          <dd className="m-0">
            <Amount value={request.amount} currency={unit} tone="capital" size="md" className="font-semibold" />
          </dd>
        </div>
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
          <dt className="min-w-24 text-text-muted">{t('adminRequests.shortenDialog.currentDue')}</dt>
          <dd className="m-0 text-text">
            <bdi dir="ltr" className="font-semibold text-heading tabular-nums">
              {currentDue}
            </bdi>{' '}
            · <span className="text-text-muted">{daysSuffix}</span>
          </dd>
        </div>
      </dl>

      <DatePicker
        id="shorten-new-due-date"
        label={t('adminRequests.shortenDialog.newDateLabel')}
        value={newDueDate}
        min={MOCK_REQUESTS_TODAY}
        max={addDaysIso(currentDue, -1)}
        error={errors.newDueDate}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
          setNewDueDate(e.target.value);
          if (errors.newDueDate) setErrors((prev) => ({ ...prev, newDueDate: undefined }));
        }}
        required
      />

      <Textarea
        id="shorten-grace-reason"
        label={t('adminRequests.shortenDialog.reasonLabel')}
        hint={t('adminRequests.shortenDialog.reasonHint')}
        error={errors.reason}
        rows={4}
        maxLength={200}
        value={reason}
        onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => {
          setReason(e.target.value);
          if (errors.reason) setErrors((prev) => ({ ...prev, reason: undefined }));
        }}
        required
      />
    </FormDialog>
  );
}

/** «التفاصيل»: عرض فقط لبيانات الطلب */
export function RequestDetailsDialog({ request, onClose }: { request: AdminRequestRecord | null; onClose: () => void }) {
  const { t } = useTranslation();
  if (!request) return null;

  const rows = [
    [t('adminRequests.columns.request'), t(`adminRequests.types.${request.type}`)],
    [t('adminRequests.columns.shareholder'), `${request.shareholderName} · ${request.accountNumber}`],
    [t('adminRequests.columns.createdAt'), request.createdAt],
    [t('adminRequests.columns.status'), t(`adminRequests.statuses.${request.status}`)],
    ...(request.deliveryMethod ? [[t('adminRequests.receiptDialog.methodLabel'), t(`adminRequests.deliveryMethods.${request.deliveryMethod}`)]] : []),
    ...(request.receiptDeadline ? [[t('adminRequests.receiptDialog.deadlineLabel'), request.receiptDeadline]] : []),
  ];

  return (
    <ConfirmDialog
      open
      hideCancel
      id="admin-request-details"
      title={t('adminRequests.detailsTitle', { reference: request.reference })}
      amount={request.amount}
      currency={currencyLabel(request.currency)}
      amountLabel={t('adminRequests.columns.amount')}
      amountTone="capital"
      confirmLabel={t('common.close')}
      onCancel={onClose}
      onConfirm={onClose}
    >
      <dl className="m-0 flex flex-col gap-1.5 text-sm/5.5">
        {rows.map(([term, value]) => (
          <div key={term} className="flex justify-between gap-3">
            <dt className="text-text-muted">{term}</dt>
            <dd className="m-0 text-text"><bdi>{value}</bdi></dd>
          </div>
        ))}
      </dl>
    </ConfirmDialog>
  );
}
