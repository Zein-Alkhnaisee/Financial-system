import { useState } from 'react';
import { Check, Pencil, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Amount, Button, formatAmount } from '@/ui';
import type {
  DistributionPreviewSummary,
  ProfitDistributionDraft,
} from '../types/profits.types.ts';
import { formatBalancesSubtext } from './Step2IncludedShareholders.tsx';

interface Step3PreviewSharesProps {
  draft: ProfitDistributionDraft;
  summary: DistributionPreviewSummary;
  onChangeCustomNote: (shareholderId: string, note: string | null) => void;
  onBack: () => void;
  onNext: () => void;
}

export function Step3PreviewShares({
  draft,
  summary,
  onChangeCustomNote,
  onBack,
  onNext,
}: Step3PreviewSharesProps) {
  const { t } = useTranslation();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState('');

  const includedRows = summary.rows.filter((r) => r.included);

  const startEditNote = (shareholderId: string, currentCustom: string | null) => {
    setEditingId(shareholderId);
    setEditingValue(currentCustom ?? draft.note);
  };

  const saveEditNote = (shareholderId: string) => {
    const trimmed = editingValue.trim();
    if (!trimmed || trimmed === draft.note.trim()) {
      onChangeCustomNote(shareholderId, null);
    } else {
      onChangeCustomNote(shareholderId, trimmed);
    }
    setEditingId(null);
  };

  const methodLabel =
    draft.capitalMethod === 'snapshot'
      ? t('profits.step1.methodSnapshotTitle')
      : t('profits.step1.methodDailyAverageTitle');

  const stripDecimalsIfZero = (amount: string) =>
    formatAmount(amount).text.replace(/\.00$/, '');

  return (
    <section className="flex flex-col gap-5 rounded-[12px] border border-border bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="m-0 text-base/6 font-semibold text-heading">{t('profits.step3.sectionTitle')}</h2>
        <p className="m-0 text-xs/5 text-text-muted">
          {methodLabel} · <bdi dir="ltr">EUR = {draft.exchangeRates.EUR}</bdi> ·{' '}
          {t('profits.step3.goldRateInline', { rate: draft.exchangeRates.GOLD })}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col justify-between gap-1.5 rounded-[10px] border border-border bg-surface-2/85 p-4">
          <span className="text-xs/4.5 font-medium text-text-muted">
            {t('profits.step3.kpiDistributable')}
          </span>
          <Amount value={summary.distributableAmount} currency="USD" size="lg" />
          <span className="text-[11px]/4.5 text-text-muted">
            {t('profits.step3.kpiDistributableHint', {
              percent: summary.percentDisplay,
              total: stripDecimalsIfZero(summary.externalAmount),
              remainder: stripDecimalsIfZero(summary.companyBaseRemainder),
            })}
          </span>
        </div>

        <div className="flex flex-col justify-between gap-1.5 rounded-[10px] border border-success/30 bg-success-soft/45 p-4">
          <span className="text-xs/4.5 font-semibold text-success">
            {t('profits.step3.kpiAllocated', { count: summary.selectedCount })}
          </span>
          <Amount value={summary.allocatedToSelected} currency="USD" tone="profit" size="lg" />
          <span className="text-[11px]/4.5 text-text-muted">
            {t('profits.step4.allActiveCount', { count: summary.selectedCount })}
          </span>
        </div>

        <div className="flex flex-col justify-between gap-1.5 rounded-[10px] border border-capital/35 bg-capital-soft/55 p-4">
          <span className="text-xs/4.5 font-semibold text-capital">
            {t('profits.step3.kpiUnselected')}
          </span>
          <Amount
            value={summary.unselectedSharesAmount}
            currency="USD"
            tone={summary.unselectedCount > 0 ? 'capital' : undefined}
            size="lg"
          />
          <span className="text-[11px]/4.5 text-text-muted">
            {summary.unselectedCount === 0
              ? t('profits.step3.kpiUnselectedNoneHint', {
                  amount: stripDecimalsIfZero(summary.distributableAmount),
                })
              : t('profits.step3.kpiUnselectedSomeHint', { count: summary.unselectedCount })}
          </span>
        </div>

        <div className="flex flex-col justify-between gap-1.5 rounded-[10px] border border-primary/25 bg-primary-soft/45 p-4">
          <span className="text-xs/4.5 font-medium text-primary-text">
            {t('profits.step3.kpiTotalActiveCapital')}
          </span>
          <Amount value={summary.totalActiveCapitalUsd} currency="USD" size="lg" />
          <span className="text-[11px]/4.5 text-text-muted">
            {t('profits.step2.allActiveDesc', { count: summary.activeCount })}
          </span>
        </div>
      </div>

      <div className="overflow-x-auto rounded-[10px] border border-border">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-border bg-surface-2 text-xs/5 font-semibold text-text-muted">
              <th className="px-4 py-3 text-start font-semibold">{t('profits.step3.columns.shareholder')}</th>
              <th className="px-4 py-3 text-start font-semibold">{t('profits.step3.columns.approvedCapital')}</th>
              <th className="px-4 py-3 text-start font-semibold">{t('profits.step3.columns.ratio')}</th>
              <th className="px-4 py-3 text-start font-semibold">{t('profits.step3.columns.share')}</th>
              <th className="px-4 py-3 text-start font-semibold">{t('profits.step3.columns.note')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {includedRows.map((row) => {
              const subtext = formatBalancesSubtext(
                row.shareholder.balances,
                t('profits.units.goldGram'),
              );
              const isEditing = editingId === row.shareholder.id;

              return (
                <tr key={row.shareholder.id} className="align-middle hover:bg-surface-2/40">
                  <td className="px-4 py-3">
                    <div className="flex flex-col">
                      <span className="font-semibold text-heading">{row.shareholder.name}</span>
                      <bdi dir="ltr" className="text-xs/4.5 tabular-nums text-text-muted">
                        {row.shareholder.accountNumber}
                      </bdi>
                    </div>
                  </td>

                  <td className="px-4 py-3">
                    <div className="flex flex-col items-start">
                      <Amount value={row.capitalUsd} tone="capital" />
                      {subtext && <span className="text-[11px]/4 text-text-muted">{subtext}</span>}
                    </div>
                  </td>

                  <td className="px-4 py-3">
                    <bdi dir="ltr" className="font-medium tabular-nums text-text">
                      {row.ratioPercentText}
                    </bdi>
                  </td>

                  <td className="px-4 py-3">
                    <div className="flex flex-col items-start">
                      <Amount value={row.shareAmount} tone="profit" />
                      {row.extraCent && (
                        <span className="text-[11px]/4 text-text-muted">
                          {t('profits.step3.extraCentHint')}
                        </span>
                      )}
                    </div>
                  </td>

                  <td className="px-4 py-3">
                    {isEditing ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={editingValue}
                          maxLength={200}
                          onChange={(e) => setEditingValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') saveEditNote(row.shareholder.id);
                            if (e.key === 'Escape') setEditingId(null);
                          }}
                          className="h-8 w-48 rounded-xs border border-primary bg-surface px-2 text-xs text-text focus:outline-none"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => saveEditNote(row.shareholder.id)}
                          aria-label={t('common.save')}
                          className="inline-flex size-7 cursor-pointer items-center justify-center rounded-xs border-0 bg-primary text-on-primary hover:bg-primary-hover"
                        >
                          <Check size={14} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          aria-label={t('common.cancel')}
                          className="inline-flex size-7 cursor-pointer items-center justify-center rounded-xs border border-border bg-surface text-text-muted hover:text-text"
                        >
                          <X size={14} aria-hidden="true" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <span
                          className={`max-w-[180px] truncate text-xs/5 ${
                            row.customNote ? 'font-medium text-heading' : 'text-text-muted'
                          }`}
                          title={row.customNote ?? draft.note}
                        >
                          {row.customNote ?? t('profits.step3.generalNoteLabel')}
                        </span>
                        <button
                          type="button"
                          onClick={() => startEditNote(row.shareholder.id, row.customNote)}
                          aria-label={t('profits.step3.editNoteAria', { name: row.shareholder.name })}
                          className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-xs border-0 bg-transparent text-primary-text hover:bg-primary-soft"
                        >
                          <Pencil size={13} aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="m-0 text-xs/5 text-text-muted">
        {t('profits.step3.formulaFootnote', {
          totalCapital: summary.totalActiveCapitalUsd,
          distributable: summary.distributableAmount,
          leftover: summary.remainderPoolDistributed,
        })}
      </p>

      <div className="flex items-center justify-between border-t border-border pt-4">
        <Button variant="ghost" onClick={onBack}>
          {t('profits.actions.previous')}
        </Button>
        <Button variant="primary" onClick={onNext}>
          {t('profits.step3.nextApprove')}
        </Button>
      </div>
    </section>
  );
}
