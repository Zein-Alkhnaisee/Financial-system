import { useState } from 'react';
import { PieChart } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Alert, Amount, AnimatedNumber, Button, StatCard, Tabs } from '@/ui';
import { AsyncState } from '@/components';
import { env } from '@/configs/env';
import { PATHS } from '@/configs/paths';
import { PERM } from '@/configs/permissions';
import { useCan } from '@/hooks/useCan';
import type { Currency } from '@/types/money';
import { currencyLabel } from '@/utils';
import { CapitalAnalysisSkeleton } from '../components/CapitalAnalysisSkeleton.tsx';
import { CapitalDonutChart } from '../components/CapitalDonutChart.tsx';
import { CapitalShareholdersTable } from '../components/CapitalShareholdersTable.tsx';
import { useCapitalAnalysis } from '../hooks/useCapitalAnalysis.ts';
import type { CapitalAnalysisScenario } from '../types/capitalAnalysis.types.ts';

const CURRENCIES: readonly Currency[] = ['USD', 'EUR', 'GOLD'];
const MONEY_CARD = '@container';
const FLUID_AMOUNT = 'text-[clamp(1.25rem,12.5cqi,1.875rem)]!';

function isCurrency(value: string): value is Currency {
  return CURRENCIES.includes(value as Currency);
}

/**
 * تحليل رؤوس الأموال لكل عملة على حدة دون تحويل بين العملات.
 * معاينة الحالات في وضع المحاكاة فقط: ‎#/admin/capital-analysis?preview=loading أو ‎?preview=empty أو ‎?preview=error
 */
export function CapitalAnalysisPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const can = useCan();
  const [params] = useSearchParams();

  const canView = can(PERM.shareholdersView);
  const preview = env.useMocks ? params.get('preview') : null;
  const scenario: CapitalAnalysisScenario | undefined =
    preview === 'empty' || preview === 'error' ? preview : undefined;

  const [currency, setCurrency] = useState<Currency>('USD');

  const query = useCapitalAnalysis(currency, scenario, canView && preview !== 'loading');

  if (!canView) {
    return (
      <Alert
        tone="warning"
        title={t('capitalAnalysis.guard.title')}
        action={
          <Button variant="secondary" size="sm" onClick={() => navigate(PATHS.admin.home)}>
            {t('common.backToHome')}
          </Button>
        }
      >
        {t('capitalAnalysis.guard.body')}
      </Alert>
    );
  }

  const isLoading = preview === 'loading' || query.isLoading;
  const isError = !isLoading && (preview === 'error' || query.isError);
  const summary = query.data;
  const isEmpty = !isLoading && !isError && (!summary || summary.shareholdersCount === 0);

  const currencyTabs = CURRENCIES.map((code) => ({
    key: code,
    label: t(`capitalAnalysis.currencies.${code}`),
  }));

  return (
    <div className="flex flex-1 flex-col gap-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="w-fit max-w-full rounded-md border border-border bg-surface px-1 shadow-card [&_[role=tablist]]:border-b-0">
          <Tabs
            id="capital-analysis-currency-tabs"
            label={t('capitalAnalysis.currencyTabsLabel')}
            tabs={currencyTabs}
            activeKey={currency}
            onChange={(key: string) => {
              if (isCurrency(key)) setCurrency(key);
            }}
          />
        </div>
        <p className="m-0 max-w-xl text-xs/5.5 text-text-muted">{t('capitalAnalysis.note')}</p>
      </div>

      <AsyncState
        isLoading={isLoading}
        isError={isError}
        isEmpty={isEmpty}
        onRetry={() => void query.refetch()}
        loadingFallback={<CapitalAnalysisSkeleton />}
        errorTitle={t('capitalAnalysis.error.title')}
        errorMessage={t('capitalAnalysis.error.body')}
        empty={{
          icon: <PieChart size={40} strokeWidth={1.5} />,
          title: t('capitalAnalysis.empty.title'),
          description: t('capitalAnalysis.empty.description'),
        }}
      >
        {summary && (
          <div className="flex flex-col gap-5">
            <div className="rl-stagger grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label={t('capitalAnalysis.kpi.totalCapital')}
                value={
                  <Amount
                    value={summary.totalCapital}
                    currency={currencyLabel(summary.currency)}
                    tone="capital"
                    size="xl"
                    className={FLUID_AMOUNT}
                  />
                }
                hint={t('capitalAnalysis.kpi.activeShareholdersHint')}
                className={MONEY_CARD}
              />

              <StatCard
                label={t('capitalAnalysis.kpi.shareholdersCount')}
                value={summary.shareholdersCount}
              />

              <StatCard
                label={t('capitalAnalysis.kpi.largestShare')}
                value={<AnimatedNumber value={summary.largestSharePercentText} />}
                hint={summary.largestShareholderName}
              />

              <StatCard
                label={t('capitalAnalysis.kpi.topShare', { count: summary.topConcentrationCount })}
                value={<AnimatedNumber value={summary.topConcentrationPercentText} />}
                hint={
                  summary.remainingShareholdersCount > 0
                    ? t('capitalAnalysis.kpi.remainingHint', {
                        count: summary.remainingShareholdersCount,
                      })
                    : undefined
                }
              />
            </div>

            <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
              <CapitalDonutChart summary={summary} />
              <CapitalShareholdersTable currency={summary.currency} rows={summary.rows} />
            </div>
          </div>
        )}
      </AsyncState>
    </div>
  );
}
