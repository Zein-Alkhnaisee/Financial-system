import { Banknote, ChevronLeft, Clock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { AsyncState } from '@/components';
import { Amount, Button } from '@/ui';
import { PATHS } from '@/configs/paths';
import { useAuthStore } from '@/store/authStore';
import { HeroSection } from '../components/HeroSection.tsx';
import { ProfitChart } from '../components/ProfitChart.tsx';
import { RecentMovements } from '../components/RecentMovements.tsx';
import { WalletSkeleton } from '../components/WalletSkeleton.tsx';
import { usePortfolio } from '../hooks/usePortfolio.ts';

/** يمرّره ShareholderLayout (زر العين في الشريط العلوي) */
export interface ShareholderOutletContext {
  hidden: boolean;
}

/** محفظة المساهم (/app/wallet): لوحة الرصيد الداكنة، ثم بطاقات المتاح للسحب والأرباح وآخر الحركات */
export function WalletPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const q = usePortfolio();
  const hidden = (useOutletContext() as ShareholderOutletContext | undefined)?.hidden ?? false;
  const name = useAuthStore((s) => s.user?.name ?? '');
  const data = q.data;
  const base = PATHS.shareholder.base;

  return (
    <AsyncState isLoading={q.isLoading} isError={q.isError} onRetry={() => q.refetch()} loadingFallback={<WalletSkeleton />}>
      {data && (
        <>
          <HeroSection
            data={data}
            firstName={name.trim().split(/\s+/)[0] ?? ''}
            hidden={hidden}
            onWithdrawProfit={() => navigate(PATHS.shareholder.withdrawProfit)}
            onReinvest={() => navigate(PATHS.shareholder.reinvest)}
            onWithdrawCapital={() => navigate(PATHS.shareholder.withdrawCapital)}
          />
          <div className="relative mx-auto -mt-8 grid w-full max-w-[1200px] grid-cols-1 gap-4 px-4 pb-8 sm:px-6 md:grid-cols-2 lg:-mt-10 lg:grid-cols-[minmax(0,278fr)_minmax(0,318fr)_minmax(0,360fr)] lg:items-start lg:gap-6">
            <div className="flex flex-col gap-4">
              <section
                aria-label={t('shareholderPortfolio.available.title')}
                className="flex flex-col gap-4 rounded-md border border-border bg-surface p-4 shadow-card sm:p-6"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs/4.5 text-text-muted">{t('shareholderPortfolio.available.title')}</span>
                  <span aria-hidden="true" className="inline-flex size-9 items-center justify-center rounded-sm bg-success-soft text-success">
                    <Banknote size={18} strokeWidth={1.5} />
                  </span>
                </div>
                {hidden ? (
                  <bdi dir="ltr" className="text-3xl/9.5 font-semibold text-heading tabular-nums">••••••</bdi>
                ) : (
                  <Amount value={data.availableToWithdraw} currency={data.currency} tone="heading" size="xl" />
                )}
                <Button variant="primary" onClick={() => navigate(PATHS.shareholder.withdrawProfit)} className="w-full justify-center">
                  {t('shareholderPortfolio.actions.withdrawProfit')}
                </Button>
              </section>

              {data.pendingWithdrawal && (
                <button
                  type="button"
                  onClick={() => navigate(`${base}/requests`)}
                  className="flex w-full cursor-pointer items-center gap-3 rounded-md border border-warning/25 bg-warning-soft px-4 py-3 text-start text-warning transition-colors hover:border-warning/40"
                >
                  <Clock size={18} strokeWidth={1.5} className="shrink-0" aria-hidden="true" />
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="text-sm/5 font-semibold">{t(`shareholderPortfolio.pending.${data.pendingWithdrawal.kind}`)}</span>
                    <span className="text-xs/4.5">
                      {hidden ? '••••' : <Amount value={data.pendingWithdrawal.amount} currency={data.currency} size="sm" tone="warning" />}
                      {' · '}
                      <bdi dir="ltr" className="tabular-nums">{data.pendingWithdrawal.reference}</bdi>
                    </span>
                  </span>
                  <ChevronLeft size={16} strokeWidth={1.5} className="shrink-0 ltr:rotate-180" aria-hidden="true" />
                </button>
              )}
            </div>
            <ProfitChart data={data} hidden={hidden} />
            <div className="md:col-span-2 lg:col-span-1">
              <RecentMovements items={data.movements} hidden={hidden} onViewAll={() => navigate(`${base}/transactions`)} />
            </div>
          </div>
        </>
      )}
    </AsyncState>
  );
}
