import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { DatePicker, FormDialog, Select } from '@/ui';
import type { Currency } from '@/types/money';
import { currencyLongName } from '../services/shareholderDetailsApi.ts';

interface StatementExportDialogProps {
  open: boolean;
  mode: 'print' | 'pdf';
  currencies: Currency[];
  initialCurrency: Currency;
  initialFrom: string;
  initialTo: string;
  onCancel: () => void;
  onSubmit: (params: { currency: Currency; from: string; to: string; mode: 'print' | 'pdf' }) => void;
}

/** نافذة اختيار العملة والفترة قبل طباعة أو حفظ كشف الحساب بصيغة A4 PDF (F12) */
export function StatementExportDialog({
  open,
  mode,
  currencies,
  initialCurrency,
  initialFrom,
  initialTo,
  onCancel,
  onSubmit,
}: StatementExportDialogProps) {
  const { t, i18n } = useTranslation();
  const [currency, setCurrency] = useState<Currency>(initialCurrency);
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);

  if (!open) return null;

  return (
    <FormDialog
      open
      id="shareholder-statement-export"
      title={t('shareholders.details.statementTab.exportDialogTitle')}
      description={t('shareholders.details.statementTab.exportDialogDesc')}
      submitLabel={
        mode === 'print'
          ? t('shareholders.details.statementTab.exportActionPrint')
          : t('shareholders.details.statementTab.exportActionPdf')
      }
      cancelLabel={t('common.cancel')}
      onCancel={onCancel}
      onSubmit={() => onSubmit({ currency, from, to, mode })}
    >
      <Select
        id="export-statement-currency"
        label={t('shareholders.details.statementTab.exportCurrency')}
        value={currency}
        onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
          setCurrency(e.target.value as Currency)
        }
        options={currencies.map((c) => ({
          value: c,
          label: `${currencyLongName(c, i18n.language)} (${c})`,
        }))}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <DatePicker
          id="export-statement-from"
          label={t('shareholders.details.statementTab.fromDate')}
          value={from}
          max={to || undefined}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFrom(e.target.value)}
        />
        <DatePicker
          id="export-statement-to"
          label={t('shareholders.details.statementTab.toDate')}
          value={to}
          min={from || undefined}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setTo(e.target.value)}
        />
      </div>
    </FormDialog>
  );
}
