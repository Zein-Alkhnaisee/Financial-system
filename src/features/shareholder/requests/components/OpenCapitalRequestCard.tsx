import { ChevronLeft, Clock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Amount } from '@/ui';
import type { OpenCapitalRequest } from '@/features/shareholder/wallet/types/wallet.types';

interface OpenCapitalRequestCardProps {
  request: OpenCapitalRequest;
  onOpenRequest: () => void;
}

/** شاشة «طلب رأس مال قائم»: تظهر عند وجود طلب سحب رأس مال مفتوح (قاعدة القسم 7.2: طلب واحد فقط في الوقت نفسه) */
export function OpenCapitalRequestCard({ request, onOpenRequest }: OpenCapitalRequestCardProps) {
  const { t } = useTranslation();

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col items-center gap-5 py-6 text-center sm:py-12">
      <div
        aria-hidden="true"
        className="flex size-20 items-center justify-center rounded-full bg-capital-soft text-capital"
      >
        <Clock size={32} strokeWidth={1.5} />
      </div>

      <div className="flex flex-col gap-1.5">
        <h1 className="m-0 text-2xl/8 font-semibold text-heading">
          {t('shareholderRequests.capitalWithdrawal.openRequest.title')}
        </h1>
        <p className="m-0 text-sm/5.5 text-text-muted">
          {t('shareholderRequests.capitalWithdrawal.openRequest.subtitle')}
        </p>
      </div>

      <button
        type="button"
        onClick={onOpenRequest}
        className="flex w-full cursor-pointer flex-wrap items-center gap-3 rounded-md border border-border bg-surface px-4 py-4 text-start shadow-card transition-colors hover:border-primary/40 hover:bg-surface-2 sm:flex-nowrap sm:gap-4 sm:px-5"
      >
        <span
          aria-hidden="true"
          className="flex size-13 shrink-0 flex-col items-center justify-center rounded-full border-2 border-capital bg-surface leading-tight"
        >
          <bdi dir="ltr" className="text-sm/4 font-semibold text-heading tabular-nums">
            {request.daysRemaining}
          </bdi>
          <span className="text-xs/4 text-text-muted">
            {t('shareholderRequests.capitalWithdrawal.openRequest.daysUnit')}
          </span>
        </span>

        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-sm/5 font-semibold text-heading">
            {t('shareholderRequests.capitalWithdrawal.openRequest.cardTitle')}
          </span>
          <span className="text-xs/4.5 text-text-muted">
            <bdi dir="ltr" className="tabular-nums">{request.reference}</bdi>
            {' · '}
            {t('shareholderRequests.capitalWithdrawal.openRequest.dueLabel', { date: request.dueDate })}
          </span>
        </span>

        <span className="ms-auto inline-flex shrink-0 items-center gap-2">
          <Amount value={request.amount} currency={request.currency} tone="capital" size="md" className="font-semibold" />
          <ChevronLeft size={16} strokeWidth={1.5} className="text-text-muted ltr:rotate-180" aria-hidden="true" />
        </span>
      </button>
    </div>
  );
}
