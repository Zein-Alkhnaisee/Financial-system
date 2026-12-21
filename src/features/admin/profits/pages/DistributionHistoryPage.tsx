import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { PATHS } from '@/configs/paths';
import { useHeaderActions, useHeaderMeta } from '@/layouts/DashboardLayout';
import { Amount, Button, ResponsiveDataTable, type ResponsiveColumn } from '@/ui';
import { getMockDistributions } from '../mocks/distributions.mock.ts';
import type { DistributionRecord } from '../types/profits.types.ts';

type Row = DistributionRecord & { id: string };

/** سجل التوزيعات السابقة وتفاصيل التوزيع المحدد (03.05) — للقراءة فقط */
export function DistributionHistoryPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  // TODO: GET /admin/profits
  const rows = useMemo<Row[]>(
    () => getMockDistributions().map((d) => ({ ...d, id: d.code })),
    [],
  );
  const [selectedCode, setSelectedCode] = useState<string>(
    () => (location.state as { code?: string } | null)?.code ?? rows[0]?.code,
  );
  const selected = rows.find((r) => r.code === selectedCode) ?? rows[0];

  useHeaderMeta({
    title: t('profits.history.title'),
    breadcrumb: [
      { label: t('nav.home'), href: `#${PATHS.admin.home}` },
      { label: t('nav.profits'), href: `#${PATHS.admin.profits}` },
      { label: t('profits.history.crumb') },
    ],
  });

  const action = useMemo(
    () => (
      <Button size="sm" onClick={() => navigate(PATHS.admin.newProfit)}>
        <Plus size={15} aria-hidden="true" />
        {t('profits.history.new')}
      </Button>
    ),
    [navigate, t],
  );
  const hasHeaderSlot = useHeaderActions(action);

  const columns: ResponsiveColumn<Row>[] = [
    {
      key: 'code',
      label: t('profits.history.columns.code'),
      render: (row) => (
        <button
          type="button"
          aria-pressed={row.code === selected?.code}
          className="cursor-pointer border-0 bg-transparent p-0 font-semibold text-primary-text"
          onClick={() => setSelectedCode(row.code)}
        >
          <bdi dir="ltr">{row.code}</bdi>
        </button>
      ),
    },
    {
      key: 'date',
      label: t('profits.history.columns.date'),
      render: (row) => (
        <bdi dir="ltr" className="text-text-muted tabular-nums">
          {row.date}
        </bdi>
      ),
    },
    {
      key: 'method',
      label: t('profits.history.columns.method'),
      render: (row) => t(`profits.history.methods.${row.method}`),
    },
    {
      key: 'distributed',
      label: t('profits.history.columns.distributed'),
      render: (row) => <Amount value={row.distributed} currency="USD" tone="profit" />,
    },
    {
      key: 'count',
      label: t('profits.history.columns.shareholders'),
      render: (row) => t('profits.step4.shareholdersCount', { total: row.shareholdersCount }),
    },
    {
      key: 'status',
      label: t('profits.history.columns.status'),
      render: () => (
        <span className="rounded-full bg-success-soft px-2.5 py-0.5 text-xs/5 font-medium text-success">
          {t('profits.history.approved')}
        </span>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      {!hasHeaderSlot && action}
      <ResponsiveDataTable
        columns={columns}
        rows={rows}
        primaryKey="code"
        onRowClick={(row: Row) => setSelectedCode(row.code)}
      />

      {selected && (
        <section
          aria-label={t('profits.history.detailsTitle')}
          className="flex flex-col gap-4 rounded-md border border-border bg-surface p-4 shadow-card sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="m-0 text-base/6 font-semibold text-heading">
              {t('profits.history.detailsTitle')}:{' '}
              <bdi dir="ltr" className="text-primary-text">
                {selected.code}
              </bdi>
            </h2>
            <span className="rounded-full border border-border bg-surface-2 px-3 py-0.5 text-xs/5 text-text-muted">
              {t('profits.history.immutable')}
            </span>
          </div>
          <dl className="m-0 grid grid-cols-1 gap-3 rounded-sm bg-surface-2 px-4 py-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              [
                t('profits.history.external'),
                <Amount key="e" value={selected.externalProfit} currency="USD" />,
              ],
              [
                t('profits.history.retained', { percent: selected.retainedPercent }),
                <Amount key="r" value={selected.retained} currency="USD" tone="capital" />,
              ],
              [t('profits.history.approvedBy'), selected.approvedBy],
              [
                t('profits.history.period'),
                <bdi key="p" dir="ltr" className="tabular-nums">
                  {selected.periodFrom} → {selected.periodTo}
                </bdi>,
              ],
            ].map(([label, value]) => (
              <div key={String(label)} className="flex flex-col gap-1">
                <dt className="text-xs/5 text-text-muted">{label}</dt>
                <dd className="m-0 text-sm/5.5 font-semibold text-heading">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </div>
  );
}
