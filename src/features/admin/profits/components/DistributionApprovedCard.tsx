import type { ReactNode } from 'react';
import { Bell, Building2, Check, Eye, FileText, LayoutList, Printer, Users, Wallet } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Amount, Button } from '@/ui';
import type { DistributionPreviewSummary } from '../types/profits.types.ts';

interface DistributionApprovedCardProps {
  distributionCode: string;
  summary: DistributionPreviewSummary;
  onViewDistribution: () => void;
  onOpenStatements: () => void;
  onAllDistributions: () => void;
}

interface ResultTileProps {
  icon: ReactNode;
  iconClassName: string;
  label: string;
  children: ReactNode;
}

function ResultTile({ icon, iconClassName, label, children }: ResultTileProps) {
  return (
    <div className="flex flex-col items-start gap-2 rounded-[10px] border border-border bg-bg px-4 py-3.5 text-start">
      <div className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className={`inline-flex size-7 items-center justify-center rounded-full ${iconClassName}`}
        >
          {icon}
        </span>
        <span className="text-xs/5 font-medium text-text-muted">{label}</span>
      </div>
      {children}
    </div>
  );
}

/** بطاقة نجاح اعتماد التوزيع (DIST-2026-0011) */
export function DistributionApprovedCard({
  distributionCode,
  summary,
  onViewDistribution,
  onOpenStatements,
  onAllDistributions,
}: DistributionApprovedCardProps) {
  const { t } = useTranslation();

  return (
    <section
      aria-live="polite"
      className="mx-auto w-full max-w-3xl overflow-hidden rounded-[16px] border border-border bg-surface shadow-[var(--shadow-card)]"
    >
      {/* Hero */}
      <div className="relative flex flex-col items-center gap-3 bg-gradient-to-b from-success-soft/70 to-transparent px-4 pt-8 pb-5 text-center sm:px-6 sm:pt-10 sm:pb-6">
        <span className="relative inline-flex size-16 items-center justify-center" aria-hidden="true">
          <span className="absolute inset-0 animate-ping rounded-full bg-success/20 [animation-iteration-count:2]" />
          <span className="absolute inset-0 rounded-full bg-success-soft ring-8 ring-success/10" />
          <span className="relative inline-flex size-10 items-center justify-center rounded-full bg-success text-white shadow-sm">
            <Check size={22} strokeWidth={3} />
          </span>
        </span>

        <h2 className="m-0 mt-1 text-xl/8 font-bold text-heading">{t('profits.approved.title')}</h2>
        <p className="m-0 max-w-md text-sm/6 text-text-muted">{t('profits.approved.subtitle')}</p>

        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs/5 text-text-muted">
          {t('profits.approved.codeLabel')}
          <bdi dir="ltr" className="font-bold tracking-wide tabular-nums text-heading">
            {distributionCode}
          </bdi>
        </span>
      </div>

      {/* Results */}
      <div className="grid gap-3 px-4 sm:grid-cols-3 sm:px-6">
        <ResultTile
          icon={<Wallet size={15} />}
          iconClassName="bg-success-soft text-success"
          label={t('profits.approved.allocatedLabel')}
        >
          <Amount value={summary.allocatedToSelected} currency="USD" tone="profit" size="lg" />
        </ResultTile>

        <ResultTile
          icon={<Users size={15} />}
          iconClassName="bg-primary-soft text-primary"
          label={t('profits.approved.shareholdersLabel')}
        >
          <bdi dir="ltr" className="text-[18px] font-semibold tabular-nums text-heading">
            {summary.selectedCount}
          </bdi>
        </ResultTile>

        <ResultTile
          icon={<Building2 size={15} />}
          iconClassName="bg-capital-soft text-capital"
          label={t('profits.approved.remainderLabel')}
        >
          <Amount value={summary.totalCompanyRemainder} currency="USD" tone="capital" size="lg" />
        </ResultTile>
      </div>

      {/* Notification note */}
      <div className="mx-4 mt-4 flex items-start gap-2.5 rounded-[10px] bg-primary-soft/60 px-4 py-3 text-start text-xs/5.5 text-text sm:mx-6">
        <Bell size={15} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
        <span>{t('profits.approved.notified', { count: summary.selectedCount })}</span>
      </div>

      {/* Actions */}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 border-t border-border bg-bg/50 px-4 py-4 sm:px-6">
        <Button variant="primary" onClick={() => window.print()}>
          <Printer size={16} aria-hidden="true" />
          {t('profits.print.button')}
        </Button>
        <Button variant="secondary" onClick={onViewDistribution}>
          <Eye size={16} aria-hidden="true" />
          {t('profits.approved.viewDistribution')}
        </Button>
        <Button variant="secondary" onClick={onOpenStatements}>
          <FileText size={16} aria-hidden="true" />
          {t('profits.approved.statements')}
        </Button>
        <Button variant="ghost" onClick={onAllDistributions}>
          <LayoutList size={16} aria-hidden="true" />
          {t('profits.approved.allDistributions')}
        </Button>
      </div>
    </section>
  );
}
