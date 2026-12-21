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

const CARD = 'flex flex-col gap-4 rounded-[12px] border border-border bg-surface p-4 shadow-[var(--shadow-card)] sm:p-6';
const CARD_TITLE = 'm-0 text-base/6 font-semibold text-heading';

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
    <div className="flex flex-col gap-5">
      <section className={CARD}>
      <h2 className={CARD_TITLE}>{t('profits.step1.sectionTitle')}</h2>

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
        className="flex flex-col gap-2.5 rounded-[10px] border border-primary/25 bg-primary-soft/60 p-3.5 text-sm/5.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-x-4 sm:gap-y-2 sm:px-4 sm:py-3"
        aria-live="polite"
      >
        {/* السطر الأول في الموبايل / الطرف الأيمن في سطح المكتب */}
        <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-start sm:gap-x-2.5 sm:gap-y-1.5">
          <div className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-2.5">
            <span className="font-semibold text-primary-text">{t('profits.step1.distributableLabel')}</span>
            <span className="hidden font-medium text-text-muted sm:inline">=</span>
            <bdi
              dir="ltr"
              className="inline-flex items-center gap-1 text-xs/4.5 font-semibold tabular-nums text-text-muted sm:gap-1.5 sm:text-sm/5.5 sm:text-heading"
            >
              <span>{formatAmount(breakdown.externalAmount).text}</span>
              <span className="text-text-muted">×</span>
              <span className="rounded-xs border border-primary/20 bg-surface px-1.5 py-0.5 text-[11px]/4 font-semibold text-primary-text sm:text-xs/4.5">
                {breakdown.percentDisplay}%
              </span>
            </bdi>
          </div>

          <span className="hidden font-medium text-text-muted sm:inline">=</span>

          <span className="inline-flex shrink-0 items-center rounded-xs border border-success/30 bg-success-soft/80 px-2.5 py-1 sm:py-0.5">
            <Amount value={breakdown.distributableAmount} currency="USD" tone="profit" size="lg" />
          </span>
        </div>

        {/* السطر الثاني في الموبايل / الطرف الأيسر في سطح المكتب */}
        <div className="flex items-center justify-between gap-2 border-t border-primary/15 pt-2 sm:border-0 sm:pt-0">
          <span className="text-xs/4.5 font-medium text-text-muted sm:hidden">
            {t('profits.step1.companyRemainder')}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-xs border border-capital/30 bg-capital-soft/75 px-2.5 py-1 text-xs/4.5 font-medium text-capital">
            <span className="hidden sm:inline">{t('profits.step1.companyRemainder')}</span>
            <Amount value={breakdown.companyRemainder} currency="USD" tone="capital" size="sm" />
          </span>
        </div>
      </div>

      </section>

      <section className={CARD}>
        <h2 className={CARD_TITLE}>{t('profits.step1.capitalMethodTitle')}</h2>

        <div role="radiogroup" aria-label={t('profits.step1.capitalMethodTitle')} className="grid grid-cols-1 gap-3 md:grid-cols-2">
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
      </section>

      <section className={CARD}>
        <h2 className={CARD_TITLE}>{t('profits.step1.exchangeRatesTitle')}</h2>

        <p className="m-0 text-xs/5 text-text-muted">{t('profits.step1.exchangeRatesDesc')}</p>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
      </section>

      <section className={CARD}>
      <Textarea
        id="profit-note"
        label={t('profits.step1.noteLabel')}
        rows={3}
        maxLength={200}
        value={draft.note}
        onChange={(e) => onChange({ note: e.target.value })}
        hint={t('profits.step1.noteHint')}
      />

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex flex-wrap items-center gap-1">
          <Button variant="ghost" onClick={onCancel}>
            {t('common.cancel')}
          </Button>
          {/* لا توجد صفحة للسجل بعد */}
        </div>
        <Button variant="primary" onClick={onNext}>
          {t('profits.step1.nextIncluded')}
        </Button>
      </div>
      </section>
    </div>
  );
}
