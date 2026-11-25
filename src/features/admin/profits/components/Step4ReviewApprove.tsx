import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Coins,
  FileText,
  Percent,
  Scale,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Amount, Button, formatAmount } from '@/ui';
import type {
  DistributionPreviewSummary,
  ProfitDistributionDraft,
} from '../types/profits.types.ts';

interface Step4ReviewApproveProps {
  draft: ProfitDistributionDraft;
  summary: DistributionPreviewSummary;
  onBack: () => void;
  onApproveClick: () => void;
}

export function Step4ReviewApprove({
  draft,
  summary,
  onBack,
  onApproveClick,
}: Step4ReviewApproveProps) {
  const { t } = useTranslation();

  const customNoteRows = summary.rows.filter((r) => r.included && r.customNote);
  const customNoteNames = customNoteRows.map((r) => r.shareholder.name);

  const methodShort =
    draft.capitalMethod === 'snapshot'
      ? t('profits.step4.methodSnapshotShort')
      : t('profits.step4.methodDailyAverageShort');

  const includedLabel =
    draft.scope === 'all_active'
      ? t('profits.step4.allActiveCount', { count: summary.activeCount })
      : t('profits.step4.selectedCount', {
          selected: summary.selectedCount,
          total: summary.activeCount,
        });

  return (
    <section className="flex flex-col gap-5 rounded-[12px] border border-border bg-surface p-4 shadow-[var(--shadow-card)] sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
        <div className="flex flex-col gap-0.5">
          <h2 className="m-0 text-base/6 font-semibold text-heading">{t('profits.step4.sectionTitle')}</h2>
          <p className="m-0 text-xs/5 text-text-muted">
            {includedLabel} · <bdi dir="ltr">{draft.distributionDate}</bdi>
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary-soft px-3 py-1 text-xs/5 font-semibold text-primary-text">
          <Scale size={13} aria-hidden="true" />
          {methodShort}
        </span>
      </div>

      {/* بطاقات الملخص المالي البارزة */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {/* 1. الربح الخارجي ونسبة التوزيع */}
        <div className="flex flex-col justify-between gap-3 rounded-[10px] border border-primary/25 bg-primary-soft/45 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs/5 font-semibold text-primary-text">
              {t('profits.step4.rows.externalProfit')}
            </span>
            <span className="inline-flex size-7 items-center justify-center rounded-sm border border-primary/20 bg-surface text-primary-text">
              <TrendingUp size={15} aria-hidden="true" />
            </span>
          </div>
          <div className="flex flex-col gap-1.5">
            <Amount value={summary.externalAmount} currency="USD" size="2xl" />
            <div className="flex flex-wrap items-center gap-1.5 text-xs/5 text-text-muted">
              <span>{t('profits.step4.rows.distributionPercent')}:</span>
              <bdi dir="ltr" className="rounded-xs bg-primary-soft px-1.5 py-0.5 font-semibold text-primary-text">
                {summary.percentDisplay}%
              </bdi>
              <span aria-hidden="true">←</span>
              <Amount value={summary.distributableAmount} currency="USD" tone="profit" size="sm" />
            </div>
          </div>
        </div>

        {/* 2. يُضاف للمختارين */}
        <div className="flex flex-col justify-between gap-3 rounded-[10px] border border-success/30 bg-success-soft/45 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs/5 font-semibold text-success">
              {t('profits.step4.rows.allocatedToSelected')}
            </span>
            <span className="inline-flex size-7 items-center justify-center rounded-sm border border-success/25 bg-surface text-success">
              <Wallet size={15} aria-hidden="true" />
            </span>
          </div>
          <div className="flex flex-col gap-1.5">
            <Amount value={summary.allocatedToSelected} currency="USD" tone="profit" size="2xl" />
            <span className="text-xs/5 text-text-muted">{includedLabel}</span>
          </div>
        </div>

        {/* 3. يبقى للشركة */}
        <div className="flex flex-col justify-between gap-3 rounded-[10px] border border-capital/35 bg-capital-soft/55 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs/5 font-semibold text-capital">
              {t('profits.step4.rows.companyRemainder')}
            </span>
            <span className="inline-flex size-7 items-center justify-center rounded-sm border border-capital/25 bg-surface text-capital">
              <Percent size={15} aria-hidden="true" />
            </span>
          </div>
          <div className="flex flex-col gap-1.5">
            <Amount value={summary.totalCompanyRemainder} currency="USD" tone="capital" size="2xl" />
            <span className="text-xs/5 text-text-muted">
              {t('profits.step4.companyRemainderBreakdown', {
                base: formatAmount(summary.companyBaseRemainder).text,
                unselected: formatAmount(summary.unselectedSharesAmount).text,
              })}
            </span>
          </div>
        </div>
      </div>

      {/* جدول تفاصيل الاعتماد المنظّم */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="overflow-hidden rounded-[10px] border border-border bg-surface">
          <div className="divide-y divide-border text-sm/5.5">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 px-4 py-3">
              <span className="flex items-center gap-2 text-text-muted">
                <Calendar size={15} className="shrink-0 text-primary-text" aria-hidden="true" />
                {t('profits.step4.rows.distributionDate')}
              </span>
              <bdi dir="ltr" className="font-semibold tabular-nums text-heading">
                {draft.distributionDate}
              </bdi>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 px-4 py-3">
              <span className="flex items-center gap-2 text-text-muted">
                <Scale size={15} className="shrink-0 text-primary-text" aria-hidden="true" />
                {t('profits.step4.rows.capitalMethod')}
              </span>
              <span className="font-semibold text-heading">{methodShort}</span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 px-4 py-3">
              <span className="flex items-center gap-2 text-text-muted">
                <Coins size={15} className="shrink-0 text-primary-text" aria-hidden="true" />
                {t('profits.step4.rows.exchangeRates')}
              </span>
              <div className="flex flex-wrap items-center justify-end gap-1.5 text-xs/5 font-semibold text-heading">
                <span className="rounded-xs border border-border bg-surface-2 px-2 py-0.5">
                  <bdi dir="ltr">EUR = {draft.exchangeRates.EUR} USD</bdi>
                </span>
                <span className="rounded-xs border border-border bg-surface-2 px-2 py-0.5">
                  {t('profits.step3.goldRateInline', { rate: draft.exchangeRates.GOLD })}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 px-4 py-3">
              <span className="flex items-center gap-2 text-text-muted">
                <Users size={15} className="shrink-0 text-primary-text" aria-hidden="true" />
                {t('profits.step4.rows.included')}
              </span>
              <span className="font-semibold text-heading">{includedLabel}</span>
            </div>
          </div>
        </div>

        {/* بطاقة البيان والبيانات الخاصة */}
        <div className="flex flex-col justify-between gap-3 rounded-[10px] border border-border bg-surface p-4">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2 text-xs/5 font-semibold text-text-muted">
              <FileText size={15} className="shrink-0 text-primary-text" aria-hidden="true" />
              <span>{t('profits.step4.rows.note')}</span>
            </div>
            <p className="m-0 rounded-sm border border-border/80 bg-surface-2/60 px-3.5 py-2.5 text-sm/6 font-semibold text-heading">
              {draft.note}
            </p>
          </div>

          {customNoteNames.length > 0 && (
            <div className="flex flex-col gap-1.5 border-t border-border pt-3">
              <span className="text-xs/4.5 font-medium text-text-muted">
                {t('profits.step4.customNotesFor', { names: '' }).replace(/:\s*$/, '')}:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {customNoteRows.map((row) => (
                  <span
                    key={row.shareholder.id}
                    title={row.customNote ?? undefined}
                    className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary-soft/75 px-2.5 py-1 text-xs/4.5 font-medium text-primary-text"
                  >
                    <span className="font-semibold">{row.shareholder.name}</span>
                    <span className="max-w-[180px] truncate text-text-muted">
                      — {row.customNote}
                    </span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* تنبيه الاعتماد النهائي */}
      <div
        role="status"
        className="flex items-start gap-3 rounded-[10px] border border-warning/25 bg-warning-soft px-4 py-3.5"
      >
        <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-sm bg-warning/15 text-warning">
          <AlertTriangle size={18} aria-hidden="true" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <strong className="text-sm/5.5 font-semibold text-warning">
            {t('profits.step4.warningTitle')}
          </strong>
          <p className="m-0 text-xs/5.5 text-text">{t('profits.step4.warningBody')}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
        <Button variant="ghost" onClick={onBack}>
          {t('profits.actions.previous')}
        </Button>
        <Button variant="accent" onClick={onApproveClick} className="gap-1.5 px-5">
          <CheckCircle2 size={16} aria-hidden="true" />
          {t('profits.step4.approveButton')}
        </Button>
      </div>
    </section>
  );
}
