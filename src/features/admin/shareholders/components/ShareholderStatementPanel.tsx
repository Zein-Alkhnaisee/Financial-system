import { useEffect, useMemo, useState } from 'react';
import { Eye, FileDown, Printer } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  Amount,
  Button,
  DatePicker,
  EmptyState,
  ResponsiveDataTable,
  Select,
  Toast,
  type ResponsiveColumn,
} from '@/ui';
import { useAuthStore } from '@/store/authStore';
import type { Currency } from '@/types/money';
import { currencyLabel } from '@/utils';
import '@/features/admin/statements/components/statements.print.css';
import { buildPrintableStatement } from '../services/shareholderDetailsApi.ts';
import type {
  ShareholderDetailsData,
  ShareholderStatementTx,
  ShareholderStatementTxType,
} from '../types/shareholderDetails.types.ts';
import { PrintableStatementSheet } from './PrintableStatementSheet.tsx';
import { StatementExportDialog } from './StatementExportDialog.tsx';

/** كشف الحساب التفصيلي للمساهم: فلاتر، معاينة A4، طباعة وتصدير PDF */
export function ShareholderStatementPanel({ details }: { details: ShareholderDetailsData }) {
  const { t } = useTranslation();
  const currentUser = useAuthStore((s) => s.user);
  const shareholder = details.shareholder;

  const [txCurrency, setTxCurrency] = useState<'all' | Currency>('all');
  const [txType, setTxType] = useState<'all' | ShareholderStatementTxType>('all');
  const [txFrom, setTxFrom] = useState('2026-06-01');
  const [txTo, setTxTo] = useState(() => new Date().toISOString().slice(0, 10));
  const [showA4Preview, setShowA4Preview] = useState(false);
  const [exportModal, setExportModal] = useState<'print' | 'pdf' | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!toastMessage) return undefined;
    const id = window.setTimeout(() => setToastMessage(null), 4500);
    return () => window.clearTimeout(id);
  }, [toastMessage]);

  const filteredTransactions = details.transactions.filter(
    (tx) =>
      (txCurrency === 'all' || tx.currency === txCurrency) &&
      (txType === 'all' || tx.type === txType) &&
      (!txFrom || tx.effectiveDate >= txFrom) &&
      (!txTo || tx.effectiveDate <= txTo),
  );

  const primaryCurrency: Currency = details.wallets[0]?.currency ?? 'USD';
  const statementCurrency: Currency = txCurrency === 'all' ? primaryCurrency : txCurrency;
  const printableStatement = buildPrintableStatement(
    details,
    statementCurrency,
    txFrom,
    txTo,
    currentUser?.name ?? details.addedBy,
  );

  const transactionColumns = useMemo<ResponsiveColumn<ShareholderStatementTx>[]>(
    () => [
      {
        key: 'date',
        label: t('shareholders.details.statementTab.columns.date'),
        render: (row) => (
          <bdi dir="ltr" className="text-sm/5 text-text-muted tabular-nums">
            {row.effectiveDate}
          </bdi>
        ),
      },
      {
        key: 'documentNo',
        label: t('shareholders.details.statementTab.columns.documentNo'),
        render: (row) => (
          <bdi dir="ltr" className="text-sm/5 text-text-muted tabular-nums">
            {row.documentNo}
          </bdi>
        ),
      },
      {
        key: 'type',
        label: t('shareholders.details.statementTab.columns.type'),
        render: (row) => (
          <div className="flex flex-col gap-0.5">
            <span className="font-medium text-heading">{row.narration}</span>
            <span className="text-xs/4.5 text-text-muted">
              {t(`shareholders.details.statementTab.types.${row.type}`)}
            </span>
          </div>
        ),
      },
      {
        key: 'debit',
        label: t('shareholders.details.statementTab.columns.debit'),
        align: 'end',
        render: (row) =>
          row.debit ? (
            <Amount value={`-${row.debit}`} currency={currencyLabel(row.currency)} tone="negative" />
          ) : (
            <span className="text-text-muted">—</span>
          ),
      },
      {
        key: 'credit',
        label: t('shareholders.details.statementTab.columns.credit'),
        align: 'end',
        render: (row) =>
          row.credit ? (
            <Amount
              value={row.credit}
              currency={currencyLabel(row.currency)}
              showSign
              tone={row.bucket === 'capital' ? 'capital' : 'profit'}
            />
          ) : (
            <span className="text-text-muted">—</span>
          ),
      },
      {
        key: 'balanceAfter',
        label: t('shareholders.details.statementTab.columns.balanceAfter'),
        align: 'end',
        render: (row) => (
          <Amount
            value={row.balanceAfter}
            currency={currencyLabel(row.currency)}
            tone="heading"
            className="font-semibold"
          />
        ),
      },
      {
        key: 'createdBy',
        label: t('shareholders.details.statementTab.columns.createdBy'),
        render: (row) => <span className="text-sm/5 text-text-muted">{row.createdBy}</span>,
      },
    ],
    [t],
  );

  function handleExportSubmit(params: {
    currency: Currency;
    from: string;
    to: string;
    mode: 'print' | 'pdf';
  }) {
    setTxCurrency(params.currency);
    setTxFrom(params.from);
    setTxTo(params.to);
    setExportModal(null);
    if (params.mode === 'print') {
      window.setTimeout(() => window.print(), 50);
    } else {
      const filename = `كشف-حساب-${shareholder.accountNumber}-${params.currency}-${params.to || 'today'}.pdf`;
      setToastMessage(t('shareholders.details.statementTab.exportSavedToast', { filename }));
    }
  }

  return (
    <section className="flex flex-col gap-4 rounded-md border border-border bg-surface p-4 shadow-card sm:p-5">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-end">
            {details.wallets.length > 1 && (
              <div className="lg:w-40">
                <Select
                  id="sh-tx-currency"
                  label={t('shareholders.details.currency')}
                  value={txCurrency}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                    setTxCurrency(e.target.value as 'all' | Currency)
                  }
                  options={[
                    { value: 'all', label: t('shareholders.details.statementTab.allCurrencies') },
                    ...details.wallets.map((w) => ({
                      value: w.currency,
                      label: w.currency,
                    })),
                  ]}
                />
              </div>
            )}

            <div className="lg:w-48">
              <Select
                id="sh-tx-type"
                label={t('shareholders.details.statementTab.columns.type')}
                value={txType}
                onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                  setTxType(e.target.value as 'all' | ShareholderStatementTxType)
                }
                options={[
                  { value: 'all', label: t('shareholders.details.statementTab.allTypes') },
                  { value: 'capital_deposit', label: t('shareholders.details.statementTab.types.capital_deposit') },
                  { value: 'profit_distributed', label: t('shareholders.details.statementTab.types.profit_distributed') },
                  { value: 'profit_withdrawal', label: t('shareholders.details.statementTab.types.profit_withdrawal') },
                  { value: 'profit_reinvest', label: t('shareholders.details.statementTab.types.profit_reinvest') },
                  { value: 'capital_withdrawal', label: t('shareholders.details.statementTab.types.capital_withdrawal') },
                  { value: 'adjustment', label: t('shareholders.details.statementTab.types.adjustment') },
                ]}
              />
            </div>

            <div className="lg:w-40">
              <DatePicker
                id="sh-tx-from"
                label={t('shareholders.details.statementTab.fromDate')}
                value={txFrom}
                max={txTo || undefined}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setTxFrom(e.target.value)}
              />
            </div>

            <div className="lg:w-40">
              <DatePicker
                id="sh-tx-to"
                label={t('shareholders.details.statementTab.toDate')}
                value={txTo}
                min={txFrom || undefined}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setTxTo(e.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowA4Preview((v) => !v)}
            >
              <Eye size={15} aria-hidden="true" />
              {showA4Preview
                ? t('shareholders.details.statementTab.hideA4')
                : t('shareholders.details.statementTab.previewA4')}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setExportModal('print')}
            >
              <Printer size={15} aria-hidden="true" />
              {t('shareholders.details.statementTab.print')}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setExportModal('pdf')}
            >
              <FileDown size={15} aria-hidden="true" />
              {t('shareholders.details.statementTab.exportPdf')}
            </Button>
          </div>
        </div>

        {filteredTransactions.length === 0 ? (
          <EmptyState
            title={t('shareholders.details.statementTab.emptyTitle')}
            description={t('shareholders.details.statementTab.emptyBody')}
          />
        ) : (
          <ResponsiveDataTable
            columns={transactionColumns}
            rows={filteredTransactions}
            primaryKey="type"
          />
        )}

        {showA4Preview && (
          <div className="mt-2 rounded-md border border-border bg-surface-2 p-3 sm:p-6">
            <PrintableStatementSheet statement={printableStatement} />
          </div>
        )}
      </div>

      <div className="statement-print hidden print:block" aria-hidden="true">
        <PrintableStatementSheet statement={printableStatement} />
      </div>

      <StatementExportDialog
        key={exportModal ?? 'export-closed'}
        open={exportModal != null}
        mode={exportModal ?? 'pdf'}
        currencies={details.wallets.map((w) => w.currency)}
        initialCurrency={statementCurrency}
        initialFrom={txFrom}
        initialTo={txTo}
        onCancel={() => setExportModal(null)}
        onSubmit={handleExportSubmit}
      />

      {toastMessage && (
        <div className="fixed inset-x-4 bottom-4 z-(--z-toast) sm:inset-x-auto sm:bottom-6 sm:end-6">
          <Toast tone="success" message={toastMessage} onClose={() => setToastMessage(null)} />
        </div>
      )}
    </section>
  );
}
