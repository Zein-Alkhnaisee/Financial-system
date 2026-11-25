import { Lock, ShieldCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Amount } from '@/ui';
import { BRAND_PATTERN_STYLE } from '@/layouts/brandPattern';

export interface SummaryRow {
  label: string;
  value: ReactNode;
}

interface RequestSummaryCardProps {
  amount: string;
  currency: string;
  rows: SummaryRow[];
  footerNote?: string;
  disabled: boolean;
  loading: boolean;
  offline?: boolean;
  onContinue: () => void;
}

/** بطاقة ملخص الطلب الداكنة (مشتركة بين سحب الربح وإعادة الاستثمار وسحب رأس المال) */
export function RequestSummaryCard({
  amount,
  currency,
  rows,
  footerNote,
  disabled,
  loading,
  offline = false,
  onContinue,
}: RequestSummaryCardProps) {
  const { t } = useTranslation();

  return (
    <aside
      aria-label={t('shareholderRequests.summary.title')}
      style={BRAND_PATTERN_STYLE}
      className="flex flex-col gap-5 rounded-md border border-on-sidebar/10 bg-sidebar p-4 text-on-sidebar shadow-card sm:p-6"
    >
      <div className="flex flex-col gap-1">
        <span className="text-xs/4.5 text-on-sidebar-muted">{t('shareholderRequests.summary.title')}</span>
        <div className="flex items-baseline gap-2">
          <Amount value={amount} tone="on-sidebar" size="xl" />
          <bdi dir="ltr" className="text-sm/5 font-medium text-on-sidebar-muted">
            {currency}
          </bdi>
        </div>
      </div>

      <dl className="m-0 flex flex-col gap-3 border-t border-on-sidebar/15 pt-4 text-sm/5">
        {rows.map((row) => (
          <div key={row.label} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <dt className="text-xs/4.5 text-on-sidebar-muted">{row.label}</dt>
            <dd className="m-0 text-end font-medium text-on-sidebar">{row.value}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-col gap-3 border-t border-on-sidebar/15 pt-4">
        <p className="m-0 flex items-center gap-1.5 text-xs/4.5 text-on-sidebar-muted">
          <ShieldCheck size={14} strokeWidth={1.5} className="shrink-0" aria-hidden="true" />
          <span>{offline ? t('shareholderRequests.summary.offlineNotice') : t('shareholderRequests.summary.otpHint')}</span>
        </p>

        <button
          type="button"
          disabled={disabled || loading || offline}
          aria-busy={loading ? 'true' : undefined}
          onClick={onContinue}
          className="inline-flex h-10 w-full cursor-pointer items-center justify-center rounded-sm border-0 bg-on-sidebar px-4 text-sm/5 font-semibold text-on-accent transition-opacity hover:opacity-90 focus-visible:outline-on-sidebar disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? t('shareholderRequests.summary.sendingOtp') : t('shareholderRequests.summary.continue')}
        </button>

        {footerNote && (
          <p className="m-0 flex items-center justify-center gap-1.5 text-center text-xs/4.5 text-on-sidebar-muted">
            <Lock size={13} strokeWidth={1.5} className="shrink-0" aria-hidden="true" />
            <span>{footerNote}</span>
          </p>
        )}
      </div>
    </aside>
  );
}
