import { useTranslation } from 'react-i18next';
import { Amount, Button, DatePicker, Textarea, TextField, formatAmount } from '@/ui';
import type { PreviousDistributionMeta, ProfitDistributionDraft } from '../types/profits.types.ts';
import { computeDistributionBreakdown } from '../utils/profitMath.ts';
import { RadioOptionCard } from './RadioOptionCard.tsx';

interface Step1DistributionDetailsProps {
  draft: ProfitDistributionDraft;
  previousMeta: PreviousDistributionMeta;
  onChange: (patch: Partial<ProfitDistributionDraft>) => void;
  onCancel: () => void;
  onNext: () => void;
}

export function Step1DistributionDetails({
  draft,
  previousMeta,
  onChange,
  onCancel,
  onNext,
}: Step1DistributionDetailsProps) {
  const { t } = useTranslation();
  const breakdown = computeDistributionBreakdown(draft.externalProfit, draft.distributionPercent);

  return (
    <section className="flex flex-col gap-5 rounded-[12px] border border-border bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6">
      <h2 className="m-0 text-base/6 font-semibold text-heading">{t('profits.step1.sectionTitle')}</h2>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <TextField
          id="profit-external"
          label={t('profits.step1.externalProfitLabel')}
          dir="ltr"
          inputMode="decimal"
          value={draft.externalProfit}
          onChange={(e) => onChange({ externalProfit: e.target.value })}
          hint={t('profits.step1.externalProfitHint')}
        />
        <TextField
          id="profit-percent"
          label={t('profits.step1.distributionPercentLabel')}
          dir="ltr"
          inputMode="decimal"
          value={draft.distributionPercent}
          onChange={(e) => onChange({ distributionPercent: e.target.value })}
          hint={t('profits.step1.distributionPercentHint')}
        />
        <DatePicker
          id="profit-date"
          label={t('profits.step1.distributionDateLabel')}
          value={draft.distributionDate}
          onChange={(e) => onChange({ distributionDate: e.target.value })}
        />
      </div>

      <div
        className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-sm bg-surface-2 px-4 py-3 text-sm/5.5"
        aria-live="polite"
      >
        <span className="font-semibold text-heading">{t('profits.step1.distributableLabel')}</span>
        <span className="text-text-muted">=</span>
        <bdi dir="ltr" className="font-medium tabular-nums text-text">
          {formatAmount(breakdown.externalAmount).text} × {breakdown.percentDisplay}%
        </bdi>
        <span className="text-text-muted">=</span>
        <Amount value={breakdown.distributableAmount} currency="USD" tone="profit" size="lg" />
        <span className="text-xs/5 text-text-muted">
          · {t('profits.step1.companyRemainder')}{' '}
          <bdi dir="ltr" className="tabular-nums">
            {breakdown.companyRemainder}
          </bdi>
        </span>
      </div>

      <fieldset className="m-0 flex flex-col gap-3 rounded-[10px] border border-border px-4 pb-4 pt-3">
        <legend className="px-2 text-sm/5.5 font-semibold text-heading">
          {t('profits.step1.capitalMethodTitle')}
        </legend>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <RadioOptionCard
            name="capital-method"
            value="snapshot"
            checked={draft.capitalMethod === 'snapshot'}
            title={t('profits.step1.methodSnapshotTitle')}
            description={t('profits.step1.methodSnapshotDesc')}
            onSelect={() => onChange({ capitalMethod: 'snapshot' })}
          />
          <RadioOptionCard
            name="capital-method"
            value="daily_average"
            checked={draft.capitalMethod === 'daily_average'}
            title={t('profits.step1.methodDailyAverageTitle')}
            description={t('profits.step1.methodDailyAverageDesc', {
              code: previousMeta.code,
              date: previousMeta.date,
            })}
            onSelect={() => onChange({ capitalMethod: 'daily_average' })}
          />
        </div>

        <div className="flex flex-col gap-1">
          {draft.capitalMethod === 'daily_average' && (
            <p className="m-0 text-xs/5 text-text-muted">
              {t('profits.step1.dailyAverageFormulaNote', { days: previousMeta.periodDays })}
            </p>
          )}
          <p className="m-0 text-xs/5 text-text-muted">{t('profits.step1.withdrawalGraceNote')}</p>
        </div>
      </fieldset>

      <fieldset className="m-0 flex flex-col gap-3 rounded-[10px] border border-border px-4 pb-4 pt-3">
        <legend className="px-2 text-sm/5.5 font-semibold text-heading">
          {t('profits.step1.exchangeRatesTitle')}
        </legend>

        <p className="m-0 text-xs/5 text-text-muted">{t('profits.step1.exchangeRatesDesc')}</p>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <TextField
            id="rate-eur"
            label={t('profits.step1.rateEurLabel')}
            dir="ltr"
            inputMode="decimal"
            value={draft.exchangeRates.EUR}
            onChange={(e) =>
              onChange({
                exchangeRates: { ...draft.exchangeRates, EUR: e.target.value },
              })
            }
          />
          <TextField
            id="rate-gold"
            label={t('profits.step1.rateGoldLabel')}
            dir="ltr"
            inputMode="decimal"
            value={draft.exchangeRates.GOLD}
            onChange={(e) =>
              onChange({
                exchangeRates: { ...draft.exchangeRates, GOLD: e.target.value },
              })
            }
          />
        </div>
      </fieldset>

      <Textarea
        id="profit-note"
        label={t('profits.step1.noteLabel')}
        rows={3}
        maxLength={200}
        value={draft.note}
        onChange={(e) => onChange({ note: e.target.value })}
        hint={t('profits.step1.noteHint')}
      />

      <div className="flex items-center justify-between pt-1">
        <Button variant="ghost" onClick={onCancel}>
          {t('common.cancel')}
        </Button>
        <Button variant="primary" onClick={onNext}>
          {t('profits.step1.nextIncluded')}
        </Button>
      </div>
    </section>
  );
}
