import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Amount, Button, StatusBadge } from '@/ui';
import type { SubmittedRequestReceipt } from '../types/requests.types.ts';

interface RequestSubmittedCardProps {
  receipt: SubmittedRequestReceipt;
  typeLabel: string;
  deliveryLabel?: string;
  onTrackRequest: () => void;
  onBackToWallet: () => void;
}

/** شاشة نجاح إرسال الطلب المالي («وصل طلبك») مع رقم الطلب القابل للنسخ */
export function RequestSubmittedCard({
  receipt,
  typeLabel,
  deliveryLabel,
  onTrackRequest,
  onBackToWallet,
}: RequestSubmittedCardProps) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard?.writeText(receipt.reference);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* الحافظة غير متاحة في بيئة الاختبار أو المتصفح */
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col items-center gap-6 py-4 text-center">
      <div
        aria-hidden="true"
        className="flex size-16 items-center justify-center rounded-full bg-success-soft text-success animate-check-ring"
      >
        <span className="flex size-12 items-center justify-center rounded-full bg-success text-on-primary shadow-[0_8px_20px_-6px_rgba(49,101,81,0.55)]">
          <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 13l4 4L19 7" strokeDasharray="36" className="animate-check-draw" />
          </svg>
        </span>
      </div>

      <div className="flex flex-col gap-1">
        <h1 className="m-0 text-2xl/8 font-semibold text-heading">{t('shareholderRequests.submitted.title')}</h1>
        <p className="m-0 text-sm/5.5 text-text-muted">{t('shareholderRequests.submitted.subtitle')}</p>
      </div>

      <section
        aria-label={t('shareholderRequests.submitted.title')}
        className="flex w-full flex-col gap-4 rounded-md border border-border bg-surface p-4 shadow-card sm:p-6"
      >
        <div className="flex flex-col items-center gap-1">
          <span className="text-xs/4.5 text-text-muted">{typeLabel}</span>
          <Amount value={receipt.amount} currency={receipt.currency} tone="heading" size="xl" />
        </div>

        <dl className="m-0 flex flex-col gap-3 border-t border-dashed border-border pt-4 text-sm/5">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <dt className="text-xs/4.5 text-text-muted">{t('shareholderRequests.submitted.reference')}</dt>
            <dd className="m-0 inline-flex items-center gap-1.5 font-semibold text-heading">
              <bdi dir="ltr" className="tabular-nums">{receipt.reference}</bdi>
              <button
                type="button"
                aria-label={copied ? t('shareholderRequests.submitted.copiedReference') : t('shareholderRequests.submitted.copyReference')}
                onClick={() => void handleCopy()}
                className="inline-flex size-7 cursor-pointer items-center justify-center rounded-sm border-0 bg-transparent text-text-muted transition-colors hover:bg-surface-2 hover:text-text"
              >
                {copied ? <Check size={14} strokeWidth={1.5} className="text-success" aria-hidden="true" /> : <Copy size={14} strokeWidth={1.5} aria-hidden="true" />}
              </button>
            </dd>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <dt className="text-xs/4.5 text-text-muted">{t('shareholderRequests.submitted.date')}</dt>
            <dd className="m-0 font-medium text-heading">
              <bdi dir="ltr" className="tabular-nums">{receipt.createdAt}</bdi>
            </dd>
          </div>

          {deliveryLabel && (
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <dt className="text-xs/4.5 text-text-muted">{t('shareholderRequests.submitted.delivery')}</dt>
              <dd className="m-0 font-medium text-heading">{deliveryLabel}</dd>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <dt className="text-xs/4.5 text-text-muted">{t('shareholderRequests.submitted.status')}</dt>
            <dd className="m-0">
              <StatusBadge status="pending" label={t('shareholderRequests.submitted.statusPending')} />
            </dd>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <dt className="text-xs/4.5 text-text-muted">{t('shareholderRequests.submitted.amountNow')}</dt>
            <dd className="m-0 font-medium text-heading">{t('shareholderRequests.submitted.amountReserved')}</dd>
          </div>
        </dl>
      </section>

      <div className="flex w-full flex-col gap-2 sm:flex-row">
        <Button variant="primary" onClick={onTrackRequest} className="flex-1 justify-center">
          {t('shareholderRequests.submitted.trackRequest')}
        </Button>
        <Button variant="secondary" onClick={onBackToWallet} className="flex-1 justify-center">
          {t('shareholderRequests.submitted.backToWallet')}
        </Button>
      </div>
    </div>
  );
}
