import { Banknote, Landmark, Lock, TrendingUp } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Amount, Button } from '@/ui';
import { BRAND_PATTERN_STYLE } from '@/layouts/brandPattern';
import type { PortfolioSummary } from '../types/wallet.types.ts';

const MASK = '••••••';
const R = 82;
const C = 2 * Math.PI * R;
const ARC_GAP = 20;
/** درجات رأس المال والربح المخصّصة للخلفية الداكنة للوحة المحفظة (متطابقة مع التصميم المرجعي) */
const HERO_CAPITAL_RING = '#C4A77D';
const HERO_PROFIT_RING = '#6FA886';

interface Props {
  data: PortfolioSummary;
  firstName: string;
  hidden: boolean;
  onWithdrawProfit: () => void;
  onReinvest: () => void;
  onWithdrawCapital: () => void;
}

function greetingKey(hour: number) {
  return hour < 12 ? 'morning' : 'evening';
}

function Tile({ label, marker, children }: { label: string; marker: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-w-28 flex-1 flex-col gap-1 rounded-md border border-on-sidebar/15 bg-on-sidebar/8 px-3.5 py-2.5 sm:min-w-32 sm:flex-initial sm:px-4 sm:py-3">
      <span className="flex items-center gap-1.5 text-xs/4.5 text-on-sidebar-muted">
        {marker}
        {label}
      </span>
      {children}
    </div>
  );
}

const ON_DARK_ACTION =
  'inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-sm border border-on-sidebar/25 bg-on-sidebar/8 px-4 text-sm/5 font-medium text-on-sidebar transition-colors hover:bg-sidebar-hover focus-visible:outline-on-sidebar';

function parsePercent(raw: string): number {
  const cleaned = raw.trim().replace(/%/g, '');
  if (!/^\d+(\.\d+)?$/.test(cleaned)) return 0;
  const [intPart = '0', decPart = ''] = cleaned.split('.');
  const tenths = Number(intPart) * 10 + Number((decPart + '0').slice(0, 1));
  return Math.min(100, Math.max(0, tenths / 10));
}

/** لوحة الرصيد الداكنة: التحية، الإجمالي، الرأس/الربح/المحجوز، الإجراءات الثلاثة، ومخطط نسبة الربح */
export function HeroSection({ data, firstName, hidden, onWithdrawProfit, onReinvest, onWithdrawCapital }: Props) {
  const { t } = useTranslation();
  const profitPct = parsePercent(data.profitPercent);

  const val = (v: string) =>
    hidden ? (
      <bdi dir="ltr" className="text-lg/7 font-semibold text-on-sidebar tabular-nums">{MASK}</bdi>
    ) : (
      <Amount value={v} tone="on-sidebar" size="lg" />
    );

  return (
    <section
      aria-label={t('shareholderPortfolio.hero.label')}
      style={BRAND_PATTERN_STYLE}
      className="bg-sidebar pb-16 pt-8 text-on-sidebar sm:pb-20 sm:pt-10"
    >
      <div className="mx-auto flex w-full max-w-[1200px] flex-col items-center gap-8 px-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex w-full min-w-0 flex-1 flex-col items-start gap-5">
          <p className="m-0 text-sm/5.5 text-on-sidebar-muted">
            {t(`shareholderPortfolio.hero.greeting.${greetingKey(new Date().getHours())}`)}
            {'، '}
            <strong className="font-semibold text-on-sidebar">{firstName}</strong>
            {' · '}
            {t('shareholderPortfolio.hero.total')}
          </p>

          <div data-testid="total-balance" className="flex flex-wrap items-baseline gap-2">
            {hidden ? (
              <bdi dir="ltr" className="text-3xl/9.5 font-semibold tabular-nums sm:text-4xl/11">
                {MASK}
              </bdi>
            ) : (
              <Amount
                value={data.total}
                tone="on-sidebar"
                size="xl"
                className="sm:text-4xl/11"
              />
            )}
            <bdi dir="ltr" className="text-sm/5 font-medium text-on-sidebar-muted">
              {data.currency}
            </bdi>
          </div>

          <div className="flex w-full flex-wrap gap-3 sm:w-auto">
            <Tile
              label={t('shareholderPortfolio.hero.capital')}
              marker={<span aria-hidden="true" className="size-2 rounded-full" style={{ backgroundColor: HERO_CAPITAL_RING }} />}
            >
              {val(data.capital)}
            </Tile>
            <Tile
              label={t('shareholderPortfolio.hero.profit')}
              marker={<span aria-hidden="true" className="size-2 rounded-full" style={{ backgroundColor: HERO_PROFIT_RING }} />}
            >
              {val(data.profit)}
            </Tile>
            <Tile
              label={t('shareholderPortfolio.hero.reserved')}
              marker={<Lock size={12} strokeWidth={1.5} className="text-accent" aria-hidden="true" />}
            >
              {val(data.reserved)}
            </Tile>
          </div>

          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <Button variant="accent" onClick={onWithdrawProfit} className="gap-1.5">
              <Banknote size={16} strokeWidth={1.5} aria-hidden="true" />
              {t('shareholderPortfolio.actions.withdrawProfit')}
            </Button>
            <button type="button" onClick={onReinvest} className={ON_DARK_ACTION}>
              <TrendingUp size={16} strokeWidth={1.5} aria-hidden="true" />
              {t('shareholderPortfolio.actions.reinvest')}
            </button>
            <button type="button" onClick={onWithdrawCapital} className={ON_DARK_ACTION}>
              <Landmark size={16} strokeWidth={1.5} aria-hidden="true" />
              {t('shareholderPortfolio.actions.withdrawCapital')}
            </button>
          </div>
        </div>

        <div
          className="relative size-44 shrink-0 sm:size-48"
          role="img"
          aria-label={t('shareholderPortfolio.hero.donut', { percent: data.profitPercent })}
        >
          <svg viewBox="0 0 200 200" className="size-full -rotate-90 -scale-y-100" aria-hidden="true">
            {profitPct > 0 && profitPct < 100 ? (
              <>
                <circle
                  cx="100"
                  cy="100"
                  r={R}
                  fill="none"
                  strokeWidth="14"
                  strokeLinecap="round"
                  stroke={HERO_PROFIT_RING}
                  strokeDasharray={`${Math.max(0, (profitPct / 100) * C - ARC_GAP)} ${C}`}
                  strokeDashoffset={-ARC_GAP / 2}
                />
                <circle
                  cx="100"
                  cy="100"
                  r={R}
                  fill="none"
                  strokeWidth="14"
                  strokeLinecap="round"
                  stroke={HERO_CAPITAL_RING}
                  strokeDasharray={`${Math.max(0, ((100 - profitPct) / 100) * C - ARC_GAP)} ${C}`}
                  strokeDashoffset={-((profitPct / 100) * C + ARC_GAP / 2)}
                />
              </>
            ) : (
              <circle
                cx="100"
                cy="100"
                r={R}
                fill="none"
                strokeWidth="14"
                stroke={profitPct >= 100 ? HERO_PROFIT_RING : HERO_CAPITAL_RING}
              />
            )}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-0.5 text-center">
            <span className="text-xs/4.5 text-on-sidebar-muted">{t('shareholderPortfolio.hero.profitShare')}</span>
            <bdi dir="ltr" className="text-3xl/9.5 font-semibold tabular-nums">
              {data.profitPercent}%
            </bdi>
            <span className="text-xs/4.5 text-on-sidebar-muted">{t('shareholderPortfolio.hero.ofTotal')}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
