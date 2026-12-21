import { useState, type ChangeEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import { shareholderWalletPath } from '@/configs/paths';
import { Amount, cx, EmptyState, ResponsiveDataTable, Select, type ResponsiveColumn } from '@/ui';
import { currencyLabel } from '@/utils';
import { subtractAmounts } from '@/features/shareholder/requests/utils/moneyMath';
import { ShareholderPageState } from '../components/ShareholderPageState.tsx';
import { useShareholderDetails, useShareholderSubPage } from '../hooks/useShareholderPage.tsx';
import type {
  ShareholderStatementTx,
  ShareholderStatementTxType,
} from '../types/shareholderDetails.types.ts';

/** تفاصيل محفظة عملة واحدة وسجل حركاتها (Figma 02.06) */
export function WalletDetailsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { currency = '' } = useParams();
  const { shareholderId, query } = useShareholderDetails();
  const details = query.data ?? null;
  const wallet = details?.wallets.find((w) => w.currency === currency) ?? null;
  const [type, setType] = useState<'all' | ShareholderStatementTxType>('all');

  useShareholderSubPage(
    t('shareholders.profile.walletTitle', { code: currency }),
    shareholderId,
    details?.shareholder.name,
  );

  const walletTx = (details?.transactions ?? []).filter((tx) => tx.currency === currency);
  const rows = walletTx
    .filter((tx) => type === 'all' || tx.type === type)
    .sort((a, b) => b.effectiveDate.localeCompare(a.effectiveDate));
  const types = [...new Set(walletTx.map((tx) => tx.type))];

  const columns: ResponsiveColumn<ShareholderStatementTx>[] = [
    {
      key: 'ref',
      label: t('shareholders.profile.reference'),
      render: (row) => (
        <bdi dir="ltr" className="text-xs/5 font-medium text-primary-text tabular-nums">
          {row.documentNo}
        </bdi>
      ),
    },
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
      key: 'type',
      label: t('shareholders.profile.movementType'),
      render: (row) => (
        <span className="font-medium text-heading">
          {t(`shareholders.details.statementTab.types.${row.type}`)}
        </span>
      ),
    },
    {
      key: 'bucket',
      label: t('shareholders.profile.bucket'),
      render: (row) => (
        <span className={row.bucket === 'capital' ? 'text-capital' : 'text-success'}>
          {t(`shareholders.profile.buckets.${row.bucket}`)}
        </span>
      ),
    },
    {
      key: 'amount',
      label: t('shareholders.profile.amount'),
      render: (row) => (
        <Amount
          value={row.credit ?? `-${row.debit}`}
          currency={currencyLabel(row.currency)}
          showSign
          tone={!row.credit ? 'negative' : row.bucket === 'capital' ? 'capital' : 'profit'}
        />
      ),
    },
    {
      key: 'narration',
      label: t('shareholders.profile.narration'),
      render: (row) => <span className="text-sm/5 text-text">{row.narration}</span>,
    },
  ];

  const tiles = wallet
    ? ([
        ['capitalBalance', wallet.capital, 'capital'],
        ['profitBalance', wallet.profit, 'profit'],
        ['reservedCapital', wallet.reservedCapital, 'neutral'],
        ['reservedProfit', wallet.reservedProfit, 'neutral'],
        ['availableCapital', subtractAmounts(wallet.capital, wallet.reservedCapital), 'heading'],
        ['availableProfit', wallet.withdrawable, 'profit'],
      ] as const)
    : [];

  return (
    <ShareholderPageState
      isLoading={query.isLoading}
      isError={query.isError}
      isMissing={!wallet}
      onRetry={() => void query.refetch()}
    >
      {details && wallet && (
        <div className="flex flex-col gap-5">
          <dl className="m-0 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            {tiles.map(([key, value, tone]) => (
              <div
                key={key}
                className={cx(
                  'flex flex-col gap-1 rounded-md border bg-surface px-4 py-3 shadow-card',
                  key.startsWith('available') ? 'border-primary-text/30' : 'border-border',
                )}
              >
                <dt className="text-xs/5 text-text-muted">
                  {t(`shareholders.profile.tiles.${key}`)}
                </dt>
                <dd className="m-0">
                  <Amount value={value} tone={tone} size="md" className="font-bold" />
                </dd>
                <dd className="m-0 text-xs/4.5 text-text-muted">{currencyLabel(wallet.currency)}</dd>
              </div>
            ))}
          </dl>

          <section className="flex flex-col gap-4 rounded-md border border-border bg-surface p-4 shadow-card sm:p-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2 className="m-0 text-base/6 font-semibold text-heading">
                {t('shareholders.profile.logTitle')}
              </h2>
              <div className="flex flex-wrap items-end gap-3">
                <Select
                  id="wallet-currency"
                  label={t('shareholders.details.currency')}
                  value={wallet.currency}
                  onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                    setType('all');
                    navigate(shareholderWalletPath(shareholderId, e.target.value), {
                      replace: true,
                    });
                  }}
                  options={details.wallets.map((w) => ({ value: w.currency, label: w.currency }))}
                />
                <Select
                  id="wallet-type"
                  label={t('shareholders.profile.movementType')}
                  value={type}
                  onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                    setType(e.target.value as 'all' | ShareholderStatementTxType)
                  }
                  options={[
                    { value: 'all', label: t('shareholders.details.statementTab.allTypes') },
                    ...types.map((value) => ({
                      value,
                      label: t(`shareholders.details.statementTab.types.${value}`),
                    })),
                  ]}
                />
              </div>
            </div>

            {rows.length === 0 ? (
              <EmptyState
                title={t('shareholders.details.statementTab.emptyTitle')}
                description={t('shareholders.details.statementTab.emptyBody')}
              />
            ) : (
              <ResponsiveDataTable columns={columns} rows={rows} primaryKey="type" />
            )}
            <p className="m-0 text-xs/5 text-text-muted">{t('shareholders.profile.logNote')}</p>
          </section>
        </div>
      )}
    </ShareholderPageState>
  );
}
