import { useTranslation } from 'react-i18next';
import { Amount, Button, DatePicker, TextField } from '@/ui';
import type { PreviousDistributionMeta, ProfitDistributionDraft } from '../types/profits.types.ts';
import { computeDistributionBreakdown } from '../utils/profitMath.ts';
import { RadioOptionCard } from './RadioOptionCard.tsx';
import { SplitField } from './SplitField.tsx';

interface Step1DistributionDetailsProps {
  draft: ProfitDistributionDraft;
  previousMeta: PreviousDistributionMeta;
  onChange: (patch: Partial<ProfitDistributionDraft>) => void;
  onCancel: () => void;
  onNext: () => void;
}

/** يوحّد شكل حقلي المكتبة مع SplitField */
const SOFT_INPUT = '[&_[data-rl-field]]:gap-1.5 [&_input]:h-12! [&_input]:border-border! [&_input]:bg-surface-2! [&_input:focus]:border-primary!';

/** الخطوة 1: كل المعطيات في بطاقة واحدة بلا أقسام */
export function Step1DistributionDetails({ draft, previousMeta, onChange, onCancel, onNext }: Step1DistributionDetailsProps) {
  const { t } = useTranslation();
  const breakdown = computeDistributionBreakdown(draft.externalProfit, draft.distributionPercent);
  const percent = `${draft.distributionPercent || '0'}%`;

  return (
    <section className="flex flex-col gap-6 rounded-md border border-border bg-surface p-4 shadow-card min-[640px]:p-6">
      <div className="grid grid-cols-1 gap-x-5 gap-y-4 min-[900px]:grid-cols-3">
        <SplitField
          id="profit-external"
          label={t('profits.step1.externalProfitLabel')}
          value={draft.externalProfit}
          onChange={(externalProfit) => onChange({ externalProfit })}
          aside="USD"
          hint={t('profits.step1.externalProfitHint')}
        />
        <SplitField
          id="profit-percent"
          label={<>{t('profits.step1.distributionPercentLabel')} <bdi dir="ltr" className="text-primary-text">{percent}</bdi></>}
          value={draft.distributionPercent}
          onChange={(distributionPercent) => {
            // النسبة لا تتجاوز 100
            if (Number(distributionPercent) <= 100) onChange({ distributionPercent });
          }}
          aside={percent}
          hint={t('profits.step1.distributionPercentHint')}
        />
        <div className={SOFT_INPUT}>
          <DatePicker
            id="profit-date"
            label={t('profits.step1.distributionDateLabel')}
            value={draft.distributionDate}
            onChange={(e) => onChange({ distributionDate: e.target.value })}
          />
        </div>
      </div>

      <dl className="m-0 grid grid-cols-1 gap-3 rounded-sm bg-primary-soft/60 px-4 py-3 min-[480px]:grid-cols-2" aria-live="polite">
        <div className="flex flex-col gap-0.5">
          <dt className="text-xs/5 text-text-muted">{t('profits.step1.distributableLabel')}</dt>
          <dd className="m-0"><Amount value={breakdown.distributableAmount} currency="USD" tone="profit" size="lg" /></dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="text-xs/5 text-text-muted">{t('profits.step1.companyRemainder')}</dt>
          <dd className="m-0"><Amount value={breakdown.companyRemainder} currency="USD" tone="capital" size="lg" /></dd>
        </div>
      </dl>

      <div className="flex flex-col gap-1.5">
        <span id="capital-method-label" className="text-sm/5 font-medium text-text">{t('profits.step1.capitalMethodTitle')}</span>
        <div role="radiogroup" aria-labelledby="capital-method-label" className="grid grid-cols-1 gap-3 min-[768px]:grid-cols-2">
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
            description={t('profits.step1.methodDailyAverageDesc', { code: previousMeta.code, date: previousMeta.date })}
            onSelect={() => onChange({ capitalMethod: 'daily_average' })}
          />
        </div>
        <p className="m-0 text-xs/5 text-text-muted">
          {draft.capitalMethod === 'daily_average' && <>{t('profits.step1.dailyAverageFormulaNote', { days: previousMeta.periodDays })} </>}
          {t('profits.step1.withdrawalGraceNote')}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-x-5 gap-y-4 min-[640px]:grid-cols-2 min-[900px]:grid-cols-[1fr_1fr_2fr]">
        <SplitField
          id="rate-eur"
          label={t('profits.step1.rateEurLabel')}
          value={draft.exchangeRates.EUR}
          decimals={4}
          onChange={(EUR) => onChange({ exchangeRates: { ...draft.exchangeRates, EUR } })}
          aside="USD"
        />
        <SplitField
          id="rate-gold"
          label={t('profits.step1.rateGoldLabel')}
          value={draft.exchangeRates.GOLD}
          decimals={4}
          onChange={(GOLD) => onChange({ exchangeRates: { ...draft.exchangeRates, GOLD } })}
          aside="USD"
        />
        <div className={`${SOFT_INPUT} min-[640px]:col-span-2 min-[900px]:col-span-1`}>
          <TextField
            id="profit-note"
            label={t('profits.step1.noteLabel')}
            maxLength={200}
            value={draft.note}
            onChange={(e) => onChange({ note: e.target.value })}
            hint={t('profits.step1.noteHint')}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
        <Button variant="ghost" onClick={onCancel}>{t('common.cancel')}</Button>
        <Button variant="primary" onClick={onNext}>{t('profits.step1.nextIncluded')}</Button>
      </div>
    </section>
  );
}
