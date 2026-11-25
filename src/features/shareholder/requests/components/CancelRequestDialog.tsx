import { TriangleAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Amount, Button } from '@/ui';
import type { ShareholderRequestItem } from '../types/requests.types.ts';

interface CancelRequestDialogProps {
  request: ShareholderRequestItem | null;
  loading: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

/** نافذة تأكيد إلغاء طلب مع فك الحجز الفوري */
export function CancelRequestDialog({
  request,
  loading,
  onCancel,
  onConfirm,
}: CancelRequestDialogProps) {
  const { t } = useTranslation();
  if (!request) return null;

  const titleKey =
    request.kind === 'capital_withdrawal'
      ? 'titleCapital'
      : request.kind === 'reinvest'
        ? 'titleReinvest'
        : 'titleProfit';

  return (
    <div
      className="fixed inset-0 z-(--z-overlay) flex items-center justify-center bg-scrim p-3 backdrop-blur-sm sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onCancel();
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="cancel-request-title"
        aria-describedby="cancel-request-body"
        className="box-border flex max-h-[calc(100dvh-1.5rem)] w-full max-w-md flex-col items-center gap-4 overflow-y-auto rounded-md border border-border bg-surface p-4 text-center text-text shadow-overlay sm:max-h-[calc(100dvh-2rem)] sm:p-6"
      >
        <span
          aria-hidden="true"
          className="inline-flex size-12 items-center justify-center rounded-full bg-danger-soft text-danger"
        >
          <TriangleAlert size={22} strokeWidth={1.75} />
        </span>

        <h2 id="cancel-request-title" className="m-0 text-lg/7 font-semibold text-heading">
          {t(`shareholderRequests.myRequests.cancelDialog.${titleKey}`)}
        </h2>

        <p className="m-0 inline-flex flex-wrap items-center justify-center gap-1.5 text-sm/5 font-medium text-heading">
          <bdi dir="ltr" className="tabular-nums">{request.reference}</bdi>
          <span aria-hidden="true">·</span>
          <Amount value={request.amount} currency={request.currency} size="sm" tone="heading" />
        </p>

        <p id="cancel-request-body" className="m-0 text-sm/5.5 text-text-muted">
          {t('shareholderRequests.myRequests.cancelDialog.body')}
        </p>

        <div className="mt-1 grid w-full grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            disabled={loading}
            aria-busy={loading ? 'true' : undefined}
            onClick={onConfirm}
            className="inline-flex h-9 cursor-pointer items-center justify-center rounded-sm border border-danger bg-danger px-4 text-sm/5 font-semibold text-on-primary transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-55"
          >
            {loading
              ? t('shareholderRequests.myRequests.cancelDialog.cancelling')
              : t('shareholderRequests.myRequests.cancelDialog.confirm')}
          </button>
          <Button variant="secondary" disabled={loading} onClick={onCancel} className="w-full justify-center">
            {t('shareholderRequests.myRequests.cancelDialog.back')}
          </Button>
        </div>
      </div>
    </div>
  );
}
