import { useTranslation } from 'react-i18next';
import { DatePicker, cx } from '@/ui';
import type { DateRange, PeriodPreset } from '../types/statements.types.ts';
import { isRangeValid, presetRange } from '../utils/dateRange.ts';

const PRESETS: PeriodPreset[] = ['last30', 'last8Months', 'thisYear', 'sinceJoin'];

interface PeriodFieldProps {
  range: DateRange;
  onChange: (range: DateRange) => void;
  today: Date;
  /** تاريخ انضمام المساهم المختار، ويُفعِّل خيار «منذ الانضمام» */
  joinedAt?: string;
}

export function PeriodField({ range, onChange, today, joinedAt }: PeriodFieldProps) {
  const { t } = useTranslation();
  const invalid = range.from !== '' && range.to !== '' && !isRangeValid(range);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label={t('statements.steps.period')}>
        {PRESETS.map((preset) => {
          const disabled = preset === 'sinceJoin' && !joinedAt;
          const next = presetRange(preset, today, joinedAt ?? '');
          const isActive = !disabled && next.from === range.from && next.to === range.to;
          return (
            <button
              key={preset}
              type="button"
              disabled={disabled}
              aria-pressed={isActive}
              onClick={() => onChange(next)}
              className={cx(
                'cursor-pointer rounded-full border px-3 py-1 text-xs/5 disabled:cursor-not-allowed disabled:opacity-55',
                isActive
                  ? 'border-primary bg-primary-soft font-semibold text-primary-text'
                  : 'border-border-control bg-surface text-text enabled:hover:bg-surface-2',
              )}
            >
              {t(`statements.period.${preset}`)}
            </button>
          );
        })}
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <DatePicker
          id="statement-from"
          label={t('statements.period.from')}
          value={range.from}
          onChange={(e) => onChange({ ...range, from: e.target.value })}
        />
        <DatePicker
          id="statement-to"
          label={t('statements.period.to')}
          value={range.to}
          error={invalid ? t('statements.period.invalid') : undefined}
          onChange={(e) => onChange({ ...range, to: e.target.value })}
        />
      </div>
    </div>
  );
}
