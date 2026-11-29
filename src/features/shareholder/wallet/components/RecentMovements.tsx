import { ArrowDownLeft, ArrowUpRight, ChevronLeft, Sparkles, TrendingUp } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Amount } from '@/ui';
import type { MovementType, PortfolioMovement } from '../types/wallet.types.ts';

const ICON: Record<MovementType, { Icon: typeof Sparkles; box: string }> = {
  profit: { Icon: Sparkles, box: 'bg-success-soft text-success' },
  deposit: { Icon: ArrowDownLeft, box: 'bg-capital-soft text-capital' },
  withdrawal: { Icon: ArrowUpRight, box: 'bg-danger-soft text-danger' },
  reinvest: { Icon: TrendingUp, box: 'bg-capital-soft text-capital' },
};

export function RecentMovements({ items, hidden, onViewAll }: { items: PortfolioMovement[]; hidden: boolean; onViewAll: () => void }) {
  const { t } = useTranslation();
  return (
    <section
      aria-label={t('shareholderPortfolio.movements.title')}
      className="flex flex-col gap-1 rounded-md border border-border bg-surface p-4 shadow-card sm:p-6"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="m-0 text-lg/7 font-semibold text-heading">{t('shareholderPortfolio.movements.title')}</h2>
        <button
          type="button"
          onClick={onViewAll}
          className="group inline-flex cursor-pointer items-center gap-0.5 border-0 bg-transparent p-0 text-xs/4.5 font-medium text-primary-text hover:underline"
        >
          {t('shareholderPortfolio.movements.viewAll')}
          <ChevronLeft size={14} strokeWidth={1.5} className="transition-transform duration-(--duration-fast) group-hover:-translate-x-0.5 ltr:rotate-180 ltr:group-hover:translate-x-0.5" aria-hidden="true" />
        </button>
      </div>
      {items.length === 0 ? (
        <p className="m-0 py-4 text-sm/5.5 text-text-muted">{t('shareholderPortfolio.movements.empty')}</p>
      ) : (
        <ul className="rl-stagger-rows m-0 flex list-none flex-col p-0">
          {items.map((m) => {
            const { Icon, box } = ICON[m.type];
            return (
              <li key={m.id} className="group -mx-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-sm border-t border-border px-2 py-3 transition-colors duration-(--duration-fast) first:border-t-0 hover:bg-surface-2/60 sm:flex-nowrap">
                <span aria-hidden="true" className={`inline-flex size-9 shrink-0 items-center justify-center rounded-sm transition-transform duration-(--duration-fast) group-hover:scale-105 ${box}`}>
                  <Icon size={16} strokeWidth={1.5} />
                </span>
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-sm/5 font-medium text-heading">{t(`shareholderPortfolio.movements.types.${m.type}`)}</span>
                  <bdi dir="ltr" className="w-fit max-w-full truncate text-xs/4.5 text-text-muted tabular-nums">
                    {m.reference} · {m.date}
                  </bdi>
                </div>
                {hidden ? (
                  <bdi dir="ltr" className="text-sm/5 text-text-muted tabular-nums">••••</bdi>
                ) : (
                  <Amount
                    value={m.amount}
                    showSign
                    tone={m.type === 'profit' ? 'profit' : m.type === 'withdrawal' ? 'auto' : 'capital'}
                    className="font-semibold"
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
