import { useEffect, useMemo, useState } from 'react';
import { FileDown, FileSpreadsheet, FileText, Printer } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Alert, Button, Toast } from '@/ui';
import { AsyncState } from '@/components';
import { env } from '@/configs/env';
import { PATHS } from '@/configs/paths';
import { PERM } from '@/configs/permissions';
import { useCan } from '@/hooks/useCan';
import { useHeaderActions, useHeaderMeta } from '@/layouts/DashboardLayout';
import type { Currency } from '@/types/money';
import { currencyLabel, downloadCsv } from '@/utils';
import { CurrencyField } from '../components/CurrencyField.tsx';
import { PeriodField } from '../components/PeriodField.tsx';
import { ShareholderPicker } from '../components/ShareholderPicker.tsx';
import { StatementSummaryDetails, StatementSummarySkeleton } from '../components/StatementSummaryDetails.tsx';
import '../components/statements.print.css';
import { useStatementExport, useStatementSummary } from '../hooks/useStatements.ts';
import type { AccountStatementSummary, DateRange, StatementShareholder, StatementsScenario } from '../types/statements.types.ts';
import { defaultRange, isRangeValid } from '../utils/dateRange.ts';

interface Notice {
  tone: 'success' | 'danger';
  message: string;
}

/** صفوف ملف Excel: ملخص الكشف ثم حركاته */
function statementRows(s: AccountStatementSummary, t: (key: string) => string): string[][] {
  const columns = ['date', 'reference', 'description', 'credit', 'debit', 'balance'] as const;
  return [
    [t('statements.steps.shareholder'), s.shareholder.name, s.shareholder.accountNumber],
    [t('statements.steps.currency'), currencyLabel(s.currency)],
    [t('statements.steps.period'), s.from, s.to],
    [t('statements.summary.opening'), s.openingBalance],
    [t('statements.summary.credit'), s.totalCredit],
    [t('statements.summary.debit'), s.totalDebit],
    [t('statements.summary.closing'), s.closingBalance],
    [],
    columns.map((key) => t(`statements.ledger.${key}`)),
    ...s.rows.map((r) => columns.map((key) => r[key] ?? '')),
  ];
}

/** معاينة الحالات في وضع المحاكاة فقط: ‎#/admin/statements?preview=loading أو ‎?preview=error */
export function StatementsPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const can = useCan();
  const [params] = useSearchParams();

  const canView = can(PERM.reportsView);
  const preview = env.useMocks ? params.get('preview') : null;
  const scenario: StatementsScenario | undefined = preview === 'error' ? 'error' : undefined;

  const [today] = useState(() => new Date());
  const [shareholder, setShareholder] = useState<StatementShareholder | null>(null);
  const [currencyChoice, setCurrencyChoice] = useState<Currency | null>(null);
  const [range, setRange] = useState<DateRange>(() => defaultRange(today));
  const [notice, setNotice] = useState<Notice | null>(null);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(null), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const currency: Currency | null = !shareholder
    ? null
    : shareholder.currencies.length === 1
      ? shareholder.currencies[0]
      : currencyChoice && shareholder.currencies.includes(currencyChoice)
        ? currencyChoice
        : null;
  const rangeValid = isRangeValid(range);
  const ready = canView && shareholder !== null && currency !== null && rangeValid;

  const summaryQuery = useStatementSummary(
    ready ? { shareholderId: shareholder.id, currency, from: range.from, to: range.to } : null,
    scenario,
    preview !== 'loading',
  );
  const summary = ready ? (summaryQuery.data ?? null) : null;
  const isLoading = preview === 'loading' || (ready && summaryQuery.isLoading);
  const isError = !isLoading && (preview === 'error' || (ready && summaryQuery.isError));

  const exportMutation = useStatementExport({
    onSaved: (file) => setNotice({ tone: 'success', message: t('statements.toast.saved', { filename: file.filename }) }),
    onFailed: () => setNotice({ tone: 'danger', message: t('statements.toast.exportFailed') }),
  });

  const actionsDisabled = !summary || isLoading || isError;
  const { mutate: exportPdf, isPending: isExporting } = exportMutation;

  const headerActions = useMemo(
    () =>
      canView ? (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={actionsDisabled}
            loading={isExporting}
            loadingText={t('statements.actions.preparing')}
            onClick={() => summary && exportPdf(summary)}
          >
            <FileDown size={15} aria-hidden="true" />
            {t('statements.actions.pdf')}
          </Button>
          <Button variant="secondary" size="sm" disabled={actionsDisabled} onClick={() => summary && downloadCsv(`statement-${summary.shareholder.accountNumber}-${summary.currency}-${summary.to}.csv`, statementRows(summary, t))}>
            <FileSpreadsheet size={15} aria-hidden="true" />
            {t('statements.actions.excel')}
          </Button>
          <Button size="sm" disabled={actionsDisabled} onClick={() => window.print()}>
            <Printer size={15} aria-hidden="true" />
            {t('statements.actions.print')}
          </Button>
        </div>
      ) : null,
    [canView, actionsDisabled, isExporting, exportPdf, summary, t],
  );
  const hasHeaderSlot = useHeaderActions(headerActions);

  useHeaderMeta({
    title: t('statements.pageTitle'),
    breadcrumb: [
      { label: t('nav.home'), href: `#${PATHS.admin.home}` },
      { label: t('nav.statements') },
      ...(shareholder
        ? [{ label: currency ? `${shareholder.name} (${currency})` : shareholder.name }]
        : []),
    ],
  });

  if (!canView) {
    return (
      <Alert
        tone="warning"
        title={t('statements.guard.title')}
        action={
          <Button variant="secondary" size="sm" onClick={() => navigate(PATHS.admin.home)}>
            {t('common.backToHome')}
          </Button>
        }
      >
        {t('statements.guard.body')}
      </Alert>
    );
  }

  const selectShareholder = (next: StatementShareholder | null) => {
    setShareholder(next);
    setCurrencyChoice(null);
  };

  const emptyState = (() => {
    const icon = <FileText size={40} strokeWidth={1.5} />;
    if (shareholder && !rangeValid) {
      return { icon, title: t('statements.empty.range.title'), description: t('statements.empty.range.body') };
    }
    if (shareholder) {
      const list = new Intl.ListFormat(i18n.language, { type: 'conjunction' }).format(
        shareholder.currencies.map((c) => t(`statements.currency.names.${c}`)),
      );
      const key = shareholder.currencies.length === 2 ? 'bodyTwo' : 'bodyMany';
      return {
        icon,
        title: t('statements.empty.currency.title'),
        description: t(`statements.empty.currency.${key}`, { name: shareholder.name, count: shareholder.currencies.length, list }),
      };
    }
    return { icon, title: t('statements.empty.shareholder.title'), description: t('statements.empty.shareholder.body') };
  })();

  return (
    <div className="flex flex-1 flex-col gap-5">
      {!hasHeaderSlot && headerActions}

      <section
        aria-label={t('statements.form.title')}
        className="grid grid-cols-1 items-start gap-4 rounded-md border border-border bg-surface p-4 shadow-card sm:p-5 md:grid-cols-2 xl:grid-cols-4"
      >
        <ShareholderPicker
          selected={shareholder}
          onSelect={selectShareholder}
          onClear={() => selectShareholder(null)}
        />
        <CurrencyField shareholder={shareholder} currency={currency} onChange={setCurrencyChoice} />
        <PeriodField
          range={range}
          onChange={setRange}
          today={today}
          joinedAt={shareholder?.joinedAt}
        />
      </section>

      <section aria-label={t('statements.summary.title')}>
        <AsyncState
          isLoading={isLoading}
          isError={isError}
          isEmpty={!summary}
          onRetry={() => void summaryQuery.refetch()}
          loadingFallback={<StatementSummarySkeleton />}
          errorTitle={t('statements.error.title')}
          errorMessage={t('statements.error.body')}
          empty={emptyState}
        >
          {summary && <StatementSummaryDetails summary={summary} />}
        </AsyncState>
      </section>

      {summary && (
        <div className="statement-print hidden print:block" aria-hidden="true">
          <h1 className="mb-4 text-2xl font-semibold text-heading">
            {t('common.appName')} — {t('statements.print.heading')}
          </h1>
          <StatementSummaryDetails summary={summary} />
        </div>
      )}

      {notice && (
        <div className="fixed inset-x-4 bottom-4 z-(--z-toast) sm:inset-x-auto sm:bottom-6 sm:end-6">
          <Toast tone={notice.tone} message={notice.message} onClose={() => setNotice(null)} />
        </div>
      )}
    </div>
  );
}
