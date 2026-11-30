import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Amount, cx } from '@/ui';
import type { PortfolioSummary } from '../types/wallet.types.ts';

const MAX_BAR = 78;
const MIN_BAR = 16;

/** يحوّل مبلغًا نصيًا بخانتين عشريتين إلى أصغر وحدة عبر BigInt لحساب ارتفاع الأعمدة دون float */
function toMinorUnits(value: string): bigint {
  const cleaned = value.trim().replace(/,/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return 0n;
  const [intPart = '0', decPart = ''] = cleaned.split('.');
  return BigInt(intPart) * 100n + BigInt(decPart.padEnd(2, '0').slice(0, 2));
}

function barHeightPx(minor: bigint, maxMinor: bigint): number {
  if (maxMinor <= 0n || minor <= 0n) return MIN_BAR;
  const scaled = Number((minor * BigInt(MAX_BAR)) / maxMinor);
  return Math.max(MIN_BAR, scaled);
}

/** الأرباح الشهرية: القيمة الأحدث بأخضر داكن والسابقة بفاتح. المبالغ نصية وتُعرض عبر <Amount /> */
export function ProfitChart({ data, hidden }: { data: PortfolioSummary; hidden: boolean }) {
  const { t } = useTranslation();
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);
  const items = data.monthlyProfits;
  const minors = items.map((i) => toMinorUnits(i.amount));
  const maxMinor = minors.reduce((acc, m) => (m > acc ? m : acc), 0n);
  const monthName = (m: string) => t(`shareholderPortfolio.months.${Number.parseInt(m.slice(5), 10)}`);
  const since = items[0] ? monthName(items[0].month) : '';

  return (
    <section
      aria-label={t('shareholderPortfolio.chart.title')}
      className="flex flex-col gap-5 rounded-md border border-border bg-surface p-4 shadow-card sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-col gap-1">
          <span className="text-xs/4.5 text-text-muted">{t('shareholderPortfolio.chart.since', { month: since })}</span>
          {hidden ? (
            <bdi dir="ltr" className="text-2xl/8 font-semibold text-success tabular-nums">••••</bdi>
          ) : (
            <Amount value={data.monthlyProfitsTotal} currency={data.currency} showSign tone="profit" size="2xl" />
          )}
        </div>
        {data.newDistributionToday && (
          <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2.5 py-0.5 text-xs/5 font-medium text-success">
            <Sparkles size={14} strokeWidth={1.5} aria-hidden="true" />
            {t('shareholderPortfolio.chart.newToday')}
          </span>
        )}
      </div>
      {items.length === 0 ? (
        <p className="m-0 text-sm/5.5 text-text-muted">{t('shareholderPortfolio.chart.empty')}</p>
      ) : (
        <div className="relative pt-2">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-6 bottom-7 flex flex-col justify-between"
          >
            <span className="border-t border-dashed border-border/70" />
            <span className="border-t border-dashed border-border/70" />
            <span className="border-t border-dashed border-border/70" />
          </div>
          <ul className="relative m-0 flex list-none items-end justify-around gap-2 overflow-x-auto p-0 sm:gap-3">
            {items.map((i, idx) => {
              const latest = idx === items.length - 1;
              const isHovered = hoveredMonth === i.month;
              const isDimmed = hoveredMonth !== null && !isHovered;
              return (
                <li
                  key={i.month}
                  onMouseEnter={() => setHoveredMonth(i.month)}
                  onMouseLeave={() => setHoveredMonth(null)}
                  className={cx(
                    'group flex min-w-0 cursor-default flex-col items-center gap-1.5 transition-opacity duration-(--duration-fast)',
                    isDimmed && 'opacity-50',
                  )}
                >
                  <span
                    className={cx(
                      'rounded-full px-2 py-0.5 text-xs/4.5 font-medium text-heading transition-[transform,background-color] duration-(--duration-fast)',
                      isHovered && '-translate-y-0.5 scale-105 bg-success-soft',
                    )}
                  >
                    {hidden ? '••' : <Amount value={i.amount} size="sm" tone={isHovered ? 'profit' : 'heading'} className="font-semibold" />}
                  </span>
                  <span
                    aria-hidden="true"
                    className={cx(
                      'w-8 origin-bottom rounded-t-[10px] animate-bar-grow transition-[filter,transform,background-color,box-shadow] duration-(--duration-fast) sm:w-12',
                      latest
                        ? 'bg-gradient-to-t from-success to-[#22C55E] shadow-[0_8px_18px_-6px_rgba(22,101,52,0.5)]'
                        : 'bg-gradient-to-t from-success-soft to-success/35',
                      isHovered && 'scale-x-[1.06] brightness-105',
                      isHovered && !latest && 'from-success/55 to-success/80 shadow-[0_8px_16px_-6px_rgba(22,101,52,0.35)]',
                    )}
                    style={{
                      height: `${barHeightPx(minors[idx], maxMinor)}px`,
                      animationDelay: `${idx * 65}ms`,
                    }}
                  />
                  <span className={cx('text-xs/4.5 transition-colors duration-(--duration-fast)', isHovered ? 'font-semibold text-heading' : 'text-text-muted')}>
                    {monthName(i.month)}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
