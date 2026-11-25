import { useEffect, useState } from 'react';
import { FileText } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Alert, Button, Toast } from '@/ui';
import { AsyncState } from '@/components';
import { env } from '@/configs/env';
import { PATHS } from '@/configs/paths';
import { PERM } from '@/configs/permissions';
import { useCan } from '@/hooks/useCan';
import type { Currency } from '@/types/money';
import { CurrencyField } from '../components/CurrencyField.tsx';
import { PeriodField } from '../components/PeriodField.tsx';
import { ShareholderPicker } from '../components/ShareholderPicker.tsx';
import { StatementSummaryDetails, StatementSummarySkeleton } from '../components/StatementSummaryDetails.tsx';
import { StepLabel } from '../components/StepLabel.tsx';
import '../components/statements.print.css';
import { useStatementExport, useStatementSummary } from '../hooks/useStatements.ts';
import type { DateRange, StatementShareholder, StatementsScenario } from '../types/statements.types.ts';
import { defaultRange, isRangeValid } from '../utils/dateRange.ts';

interface Notice {
  tone: 'success' | 'danger';
  message: string;
}

const CARD = 'flex flex-col gap-5 rounded-md border border-border bg-surface p-4 shadow-card sm:p-5';
const CARD_TITLE = 'm-0 text-lg/7 font-semibold text-heading';

/** معاينة الحالات في وضع المحاكاة فقط: ‎#/admin/statements?preview=loading أو ‎?preview=error */
export function StatementsPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const can = useCan();
  const [params] = useSearchParams();

  const canView = can(PERM.statementsView);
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

  const actionsDisabled = !summary || isLoading || isError;

  return (
    <div className="flex flex-1 flex-col gap-5">
      <p className="m-0 text-sm text-text-muted">{t('statements.intro')}</p>

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <section className={CARD} aria-labelledby="statement-form-title">
          <h2 id="statement-form-title" className={CARD_TITLE}>
            {t('statements.form.title')}
          </h2>

          <div className="flex flex-col gap-2">
            <StepLabel step={1}>{t('statements.steps.shareholder')}</StepLabel>
            <ShareholderPicker selected={shareholder} onSelect={selectShareholder} onClear={() => selectShareholder(null)} />
          </div>

          {shareholder && (
            <div className="flex flex-col gap-2">
              <StepLabel step={2}>{t('statements.steps.period')}</StepLabel>
              <PeriodField range={range} onChange={setRange} today={today} joinedAt={shareholder.joinedAt} />
            </div>
          )}

          <div className="flex flex-col gap-2">
            <StepLabel step={shareholder ? 3 : 2}>{t('statements.steps.currency')}</StepLabel>
            <CurrencyField shareholder={shareholder} currency={currency} onChange={setCurrencyChoice} />
          </div>

          <div className="flex flex-wrap gap-2 border-t border-border pt-4">
            <Button
              variant="primary"
              disabled={actionsDisabled}
              loading={exportMutation.isPending}
              loadingText={t('statements.actions.preparing')}
              onClick={() => summary && exportMutation.mutate(summary)}
            >
              {t('statements.actions.pdf')}
            </Button>
            <Button variant="secondary" disabled={actionsDisabled} onClick={() => window.print()}>
              {t('statements.actions.print')}
            </Button>
          </div>
        </section>

        <section className={CARD} aria-labelledby="statement-summary-title">
          <h2 id="statement-summary-title" className={CARD_TITLE}>
            {t('statements.summary.title')}
          </h2>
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
            {summary && <StatementSummaryDetails summary={summary} onPreview={() => window.print()} />}
          </AsyncState>
        </section>
      </div>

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
