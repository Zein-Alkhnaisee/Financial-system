import { useMemo, useState } from 'react';
import { FileSpreadsheet, FileText, PieChart } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Alert, Button, DatePicker, Select } from '@/ui';
import { AsyncState } from '@/components';
import { env } from '@/configs/env';
import { PATHS } from '@/configs/paths';
import { PERM } from '@/configs/permissions';
import { useCan } from '@/hooks/useCan';
import { useHeaderActions, useHeaderMeta } from '@/layouts/DashboardLayout';
import type { Currency } from '@/types/money';
import { CapitalAnalysisSkeleton } from '../components/CapitalAnalysisSkeleton.tsx';
import { CurrencySummaryCards } from '../components/CurrencySummaryCards.tsx';
import { CapitalDonutChart } from '../components/CapitalDonutChart.tsx';
import { CapitalShareholdersTable } from '../components/CapitalShareholdersTable.tsx';
import { useCapitalAnalysis, useDistributedProfits } from '../hooks/useCapitalAnalysis.ts';
import type { CapitalAnalysisScenario } from '../types/capitalAnalysis.types.ts';
import { downloadCsv } from '../utils/exportReport.ts';
import { currencyLabel } from '@/utils';

const CURRENCIES: readonly Currency[] = ['USD', 'EUR', 'GOLD'];
const DEFAULT_FROM = '2026-01-01';
const DEFAULT_TO = '2026-12-18';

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

  const [from, setFrom] = useState(DEFAULT_FROM);
  const [to, setTo] = useState(DEFAULT_TO);
  const rangeInvalid = Boolean(from && to && from > to);

  const usd = useCapitalAnalysis('USD', undefined, canView && preview !== 'loading');
  const eur = useCapitalAnalysis('EUR', undefined, canView && preview !== 'loading');
  const gold = useCapitalAnalysis('GOLD', undefined, canView && preview !== 'loading');
  const distributed = useDistributedProfits(from, to, canView && !rangeInvalid && preview !== 'loading');

  useHeaderMeta({
    title: t('capitalAnalysis.reportsTitle'),
    breadcrumb: [{ label: t('nav.home'), href: `#${PATHS.admin.home}` }, { label: t('capitalAnalysis.reportsTitle') }],
  });

  const summary = query.data;
  const exportExcel = () => {
    if (!summary) return;
    const unit = currencyLabel(summary.currency);
    downloadCsv(`capital-${summary.currency}-${from}_${to}.csv`, [
      [t('capitalAnalysis.filters.currency'), unit, t('capitalAnalysis.filters.from'), from, t('capitalAnalysis.filters.to'), to],
      [t('capitalAnalysis.kpi.totalCapital'), summary.totalCapital],
      [t('capitalAnalysis.summary.distributed'), distributed.data?.[summary.currency] ?? ''],
      [],
      ['#', t('capitalAnalysis.table.columns.shareholder'), t('capitalAnalysis.table.columns.capital'), t('capitalAnalysis.table.columns.sharePercent')],
      ...summary.rows.map((r) => [String(r.rank), r.name, r.capital, r.sharePercentText]),
    ]);
  };

  const headerAction = useMemo(
    () =>
      canView ? (
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => window.print()}>
            <FileText size={15} aria-hidden="true" />
            {t('capitalAnalysis.export.pdf')}
          </Button>
          <Button variant="primary" size="sm" disabled={!summary} onClick={exportExcel}>
            <FileSpreadsheet size={15} aria-hidden="true" />
            {t('capitalAnalysis.export.excel')}
          </Button>
        </div>
      ) : null,
    // exportExcel يعتمد على summary والفترة فقط
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [canView, summary, from, to, distributed.data, t],
  );
  useHeaderActions(headerAction);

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
  const isEmpty = !isLoading && !isError && (!summary || summary.shareholdersCount === 0);

  const currencyOptions = CURRENCIES.map((code) => ({ value: code, label: t(`capitalAnalysis.currencies.${code}`) }));
  const cards = [
    { currency: 'USD' as const, capital: usd.data?.totalCapital ?? null },
    { currency: 'EUR' as const, capital: eur.data?.totalCapital ?? null },
    { currency: 'GOLD' as const, capital: gold.data?.totalCapital ?? null },
  ].map((c) => ({ ...c, distributed: distributed.data?.[c.currency] ?? null }));

  return (
    <div className="flex flex-1 flex-col gap-5">
      <section className="grid grid-cols-1 gap-3 rounded-md border border-border bg-surface p-4 shadow-card sm:grid-cols-3">
        <Select
          id="report-currency"
          label={t('capitalAnalysis.filters.currency')}
          value={currency}
          options={currencyOptions}
          onChange={(e: React.ChangeEvent<HTMLSelectElement>) => {
            if (isCurrency(e.target.value)) setCurrency(e.target.value);
          }}
        />
        <DatePicker
          id="report-from"
          label={t('capitalAnalysis.filters.from')}
          value={from}
          max={to || undefined}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFrom(e.target.value)}
        />
        <DatePicker
          id="report-to"
          label={t('capitalAnalysis.filters.to')}
          value={to}
          min={from || undefined}
          error={rangeInvalid ? t('capitalAnalysis.filters.rangeError') : undefined}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setTo(e.target.value)}
        />
      </section>

      <CurrencySummaryCards items={cards} selected={currency} />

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
