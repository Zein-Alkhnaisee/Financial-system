import { useTranslation } from 'react-i18next';
import { useTilt3D } from '@/hooks/useTilt3D';
import { Amount, formatAmount } from '@/ui';
import { currencyLabel } from '@/utils';
import { currencyLongName } from '../services/shareholderDetailsApi.ts';
import type { ShareholderDetailedWallet } from '../types/shareholderDetails.types.ts';

interface ShareholderWalletCardProps {
  wallet: ShareholderDetailedWallet;
}

/** بطاقة محفظة المساهم لعملة واحدة: رأس المال، الربح المتاح، المتاح للسحب الآن (مع المحجوز)، وإجمالي الرصيد */
export function ShareholderWalletCard({ wallet }: ShareholderWalletCardProps) {
  const { t, i18n } = useTranslation();
  const tiltProps = useTilt3D<HTMLElement>({ maxTilt: 3, glareOpacity: 0.08 });
  const unit = currencyLabel(wallet.currency);
  const currencyName = currencyLongName(wallet.currency, i18n.language);
  const hasReservedProfit = wallet.reservedProfit !== '0.00';
  const hasReservedCapital = wallet.reservedCapital !== '0.00';

  return (
    <section
      {...tiltProps}
      aria-label={t('shareholders.details.wallet.title', { currencyName, currency: wallet.currency })}
      className="rl-tilt-3d flex flex-col gap-4 rounded-md border border-border bg-surface p-4 shadow-card hover:border-primary/25 hover:shadow-card-hover sm:p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="m-0 text-base/6 font-semibold text-heading sm:text-lg/7">
          {t('shareholders.details.wallet.title', { currencyName, currency: wallet.currency })}
        </h2>
        <span className="text-xs/5 text-text-muted">
          {t('shareholders.details.wallet.lastMovement', { date: wallet.lastMovementLabel })}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {/* رأس المال */}
        <div className="flex min-w-0 flex-col gap-1.5 rounded-sm bg-capital-soft p-4 transition-transform duration-(--duration-base) hover:-translate-y-0.5">
          <span className="text-xs/5 font-semibold text-capital">
            {t('shareholders.details.wallet.capitalTitle')}
          </span>
          <Amount value={wallet.capital} currency={unit} tone="capital" size="xl" />
          <span className="text-xs/4.5 text-text-muted">
            {t('shareholders.details.wallet.capitalNote')}
          </span>
          {hasReservedCapital && (
            <span className="text-xs/4.5 font-medium text-warning">
              {t('shareholders.details.wallet.reservedCapital', {
                amount: `${formatAmount(wallet.reservedCapital).text} ${unit}`,
              })}
            </span>
          )}
        </div>

        {/* الربح المتاح */}
        <div className="flex min-w-0 flex-col gap-1.5 rounded-sm bg-success-soft p-4 transition-transform duration-(--duration-base) hover:-translate-y-0.5">
          <span className="text-xs/5 font-semibold text-success">
            {t('shareholders.details.wallet.profitTitle')}
          </span>
          <Amount value={wallet.profit} currency={unit} tone="profit" size="xl" />
          <span className="text-xs/4.5 text-text-muted">
            {t('shareholders.details.wallet.profitNote')}
          </span>
        </div>

        {/* المتاح للسحب الآن */}
        <div className="flex min-w-0 flex-col gap-1.5 rounded-sm border border-success/35 bg-surface p-4 transition-transform duration-(--duration-base) hover:-translate-y-0.5 sm:col-span-2 lg:col-span-1">
          <span className="text-xs/5 font-semibold text-success">
            {t('shareholders.details.wallet.withdrawableTitle')}
          </span>
          <Amount value={wallet.withdrawable} currency={unit} tone="profit" size="xl" />
          {hasReservedProfit ? (
            <div className="flex flex-col gap-0.5 text-xs/4.5">
              <span className="font-medium text-heading">
                {t('shareholders.details.wallet.reservedProfit', {
                  amount: `${formatAmount(wallet.reservedProfit).text} ${unit}`,
                })}
              </span>
              <span className="text-text-muted">
                {t('shareholders.details.wallet.withdrawableFormula')}
              </span>
            </div>
          ) : (
            <span className="text-xs/4.5 text-text-muted">
              {t('shareholders.details.wallet.noReserved')}
            </span>
          )}
        </div>
      </div>

      {/* إجمالي الرصيد */}
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-t border-border pt-3">
        <span className="text-xs/5 text-text-muted">
          <strong className="font-semibold text-heading">
            {t('shareholders.details.wallet.totalLabel')}
          </strong>{' '}
          · {t('shareholders.details.wallet.totalFormula')}
        </span>
        <Amount
          value={wallet.totalBalance}
          currency={unit}
          tone="heading"
          size="md"
          className="font-semibold"
        />
      </div>
    </section>
  );
}
