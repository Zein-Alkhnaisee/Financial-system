import { useState, type ReactNode } from 'react';
import { Pencil, Timer } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Amount, Button, ResponsiveDataTable, type ResponsiveColumn } from '@/ui';
import { subtractAmounts } from '@/utils/moneyMath';
import type {
  DistributionPreviewSummary,
  ProfitDistributionDraft,
  ShareholderPreviewRow,
} from '../types/profits.types.ts';
import { CustomNoteDialog } from './CustomNoteDialog.tsx';

interface Step3PreviewSharesProps {
  draft: ProfitDistributionDraft;
  summary: DistributionPreviewSummary;
  reference: string;
  expiresAt: number;
  onChangeCustomNote: (shareholderId: string, note: string | null) => void;
  onBack: () => void;
  onNext: () => void;
}

function Kpi({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 rounded-md border border-border bg-surface px-4 py-3 shadow-card">
      <span className="text-xs/5 text-text-muted">{label}</span>
      {children}
    </div>
  );
}

export function Step3PreviewShares({
  draft,
  summary,
  reference,
  expiresAt,
  onChangeCustomNote,
  onBack,
  onNext,
}: Step3PreviewSharesProps) {
  const { t } = useTranslation();
  const [editingRow, setEditingRow] = useState<ShareholderPreviewRow | null>(null);

  const rows = summary.rows.filter((r) => r.included);

  const handleSaveNote = (shareholderId: string, rawValue: string) => {
    const trimmed = rawValue.trim();
    onChangeCustomNote(shareholderId, !trimmed || trimmed === draft.note.trim() ? null : trimmed);
    setEditingRow(null);
  };

  const columns: ResponsiveColumn<ShareholderPreviewRow & { id: string }>[] = [
    {
      key: 'shareholder',
      label: t('profits.step3.columns.shareholder'),
      render: (row) => (
        <span>
          <span className="font-semibold text-heading">{row.shareholder.name}</span>{' '}
          <bdi dir="ltr" className="text-xs/4.5 text-text-muted tabular-nums">
            ({row.shareholder.accountNumber})
          </bdi>
        </span>
      ),
    },
    {
      key: 'capital',
      label: t('profits.step3.columns.approvedCapital'),
      render: (row) => <Amount value={row.capitalUsd} currency="USD" tone="capital" />,
    },
    {
      key: 'ratio',
      label: t('profits.step3.columns.ratio'),
      render: (row) => (
        <bdi dir="ltr" className="font-medium text-primary-text tabular-nums">
          {row.ratioPercentText}
        </bdi>
      ),
    },
    {
      key: 'share',
      label: t('profits.step3.columns.share'),
      render: (row) => (
        <div className="flex flex-col items-start">
          <Amount value={row.shareAmount} currency="USD" tone="profit" className="font-semibold" />
          {row.extraCent && (
            <span className="text-[11px]/4 text-text-muted">{t('profits.step3.extraCentHint')}</span>
          )}
        </div>
      ),
    },
    {
      key: 'note',
      label: t('profits.step3.columns.note'),
      render: (row) => (
        <div className="flex items-center gap-2">
          <span
            className="max-w-40 truncate text-xs/5 text-text-muted"
            title={row.customNote ?? draft.note}
          >
            {row.customNote ?? t('profits.step3.generalNoteLabel')}
          </span>
          <button
            type="button"
            onClick={() => setEditingRow(row)}
            aria-label={t('profits.step3.editNoteAria', { name: row.shareholder.name })}
            className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-xs border-0 bg-transparent text-primary-text hover:bg-primary-soft"
          >
            <Pencil size={13} aria-hidden="true" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-primary/25 bg-primary-soft px-4 py-2.5 text-xs/5 text-primary-text">
        <span className="inline-flex items-center gap-2">
          <Timer size={15} aria-hidden="true" />
          {t('profits.step3.validity', { time: new Date(expiresAt).toISOString().slice(11, 16) })}
        </span>
        <bdi dir="ltr" className="tabular-nums">
          {reference}
        </bdi>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Kpi label={t('profits.step3.external')}>
          <Amount value={summary.externalAmount} currency="USD" size="md" />
        </Kpi>
        <Kpi label={t('profits.step3.percent')}>
          <bdi dir="ltr" className="w-fit text-base/6 font-semibold text-primary-text tabular-nums">
            {summary.percentDisplay}%
          </bdi>
        </Kpi>
        <Kpi label={t('profits.step3.distributable')}>
          <Amount value={summary.distributableAmount} currency="USD" tone="profit" size="md" />
        </Kpi>
        <Kpi label={t('profits.step3.retained')}>
          <Amount value={summary.companyBaseRemainder} currency="USD" size="md" />
        </Kpi>
        <Kpi label={t('profits.step3.roundingLeft')}>
          <Amount
            value={subtractAmounts(summary.distributableAmount, summary.allocatedToSelected)}
            currency="USD"
            size="md"
          />
        </Kpi>
        <Kpi label={t('profits.step3.eligibleCapital')}>
          <Amount value={summary.totalActiveCapitalUsd} currency="USD" size="md" />
        </Kpi>
      </div>

      <section className="flex flex-col gap-3 rounded-md border border-border bg-surface p-4 shadow-card sm:p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="m-0 text-base/6 font-semibold text-heading">
            {t(
              draft.scope === 'selected'
                ? 'profits.step3.tableSelected'
                : 'profits.step3.tableAll',
              { total: rows.length },
            )}
          </h2>
          <p className="m-0 text-xs/5 text-text-muted">{t('profits.step3.tableHint')}</p>
        </div>
        <ResponsiveDataTable
          columns={columns}
          rows={rows.map((row) => ({ ...row, id: row.shareholder.id }))}
          primaryKey="shareholder"
        />
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="secondary" onClick={onBack}>
          {t('profits.actions.previous')}
        </Button>
        <Button variant="primary" onClick={onNext}>
          {t('profits.step3.nextApprove')}
        </Button>
      </div>

      {editingRow && (
        <CustomNoteDialog
          key={editingRow.shareholder.id}
          row={editingRow}
          initialNote={editingRow.customNote ?? draft.note}
          generalNote={draft.note}
          onSave={(note) => handleSaveNote(editingRow.shareholder.id, note)}
          onUseGeneralNote={() => {
            onChangeCustomNote(editingRow.shareholder.id, null);
            setEditingRow(null);
          }}
          onClose={() => setEditingRow(null)}
        />
      )}
    </div>
  );
}
