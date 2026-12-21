import { useTranslation } from 'react-i18next';
import { Amount, AnimatedNumber, StatCard, cx } from '@/ui';
import { currencyLabel } from '@/utils';
import type { AdminRequestsSummary } from '../types/adminRequests.types.ts';

interface RequestsSummaryCardsProps {
  summary: AdminRequestsSummary;
}

const MONEY_CARD = '@container';
const CENTERED = 'items-center text-center [&>span]:text-primary-text';
const FLUID_AMOUNT = 'text-[clamp(1.15rem,11cqi,1.5rem)]!';

/** بطاقات ملخص الطلبات الأربع: بانتظار المراجعة، جاهز للتسليم، رأس مال في المهلة، ومستحق خلال 30 يومًا لكل عملة على حدة */
export function RequestsSummaryCards({ summary }: RequestsSummaryCardsProps) {
  const { t } = useTranslation();
  const [firstDue, ...restDue] = summary.dueWithin30Days;

  return (
    <div className="rl-stagger grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        label={t('adminRequests.summary.pending')}
        value={<AnimatedNumber value={summary.pendingCount} />}
        className={cx(CENTERED, summary.pendingCount > 0 && 'border-accent/80 ring-1 ring-accent/25')}
      />

      <StatCard
        label={t('adminRequests.summary.readyToDeliver')}
        value={<AnimatedNumber value={summary.readyToDeliverCount} />}
        className={CENTERED}
      />

      <StatCard
        label={t('adminRequests.summary.capitalInGrace')}
        value={<AnimatedNumber value={summary.capitalInGraceCount} />}
        className={CENTERED}
      />

      <div
        className={cx(
          'flex min-w-0 flex-col items-center gap-1.5 text-center rounded-md border border-border bg-surface px-4 py-3.5 shadow-card sm:px-6 sm:py-4',
          MONEY_CARD,
        )}
      >
        <span className="text-sm/5.5 text-text-muted">
          {t('adminRequests.summary.dueWithin30Days')}
        </span>
        {firstDue ? (
          <div className="flex flex-col items-center gap-1">
            <Amount
              value={firstDue.amount}
              currency={currencyLabel(firstDue.currency)}
              tone="capital"
              size="xl"
              className={FLUID_AMOUNT}
            />
            {restDue.map((m) => (
              <span
                key={m.currency}
                className="inline-flex items-center gap-1 text-xs/5 text-text-muted"
              >
                <span aria-hidden="true">+</span>
                <Amount
                  value={m.amount}
                  currency={currencyLabel(m.currency)}
                  tone="neutral"
                  size="sm"
                />
              </span>
            ))}
          </div>
        ) : (
          <span className="pt-1 text-sm/5.5 font-medium text-text-muted">
            {t('adminRequests.summary.noneDue')}
          </span>
        )}
      </div>
    </div>
  );
}
