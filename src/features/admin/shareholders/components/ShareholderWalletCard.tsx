import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { shareholderWalletPath } from '@/configs/paths';
import { Amount } from '@/ui';
import { currencyLabel } from '@/utils';
import { addAmounts, subtractAmounts } from '@/features/shareholder/requests/utils/moneyMath';
import { currencyLongName } from '../services/shareholderDetailsApi.ts';
import type { ShareholderDetailedWallet } from '../types/shareholderDetails.types.ts';

interface ShareholderWalletCardProps {
  shareholderId: string;
  wallet: ShareholderDetailedWallet;
}

/** بطاقة محفظة لعملة واحدة (02.02): رأس المال، الأرباح، المحجوز، والمتاح */
export function ShareholderWalletCard({ shareholderId, wallet }: ShareholderWalletCardProps) {
  const { t, i18n } = useTranslation();
  const unit = currencyLabel(wallet.currency);
  const reserved = addAmounts(wallet.reservedCapital, wallet.reservedProfit);
  const available = subtractAmounts(wallet.totalBalance, reserved);

  return (
    <section
      aria-label={t('shareholders.profile.walletLabel', {
        name: currencyLongName(wallet.currency, i18n.language),
        code: wallet.currency,
      })}
      className="flex flex-col gap-4 rounded-md border border-border bg-surface p-4 shadow-card sm:p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <bdi className="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs/5 font-semibold text-primary-text">
          {wallet.currency === 'GOLD' ? `GOLD (${unit})` : wallet.currency}
        </bdi>
        <Link
          to={shareholderWalletPath(shareholderId, wallet.currency)}
          className="text-xs/5 font-medium text-primary-text no-underline hover:underline"
        >
          {t('shareholders.profile.walletDetails')}
        </Link>
      </div>

      <dl className="m-0 grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1">
          <dt className="text-xs/4.5 text-text-muted">{t('shareholders.profile.capital')}</dt>
          <dd className="m-0">
            <Amount value={wallet.capital} tone="capital" size="md" className="font-bold" />
          </dd>
        </div>
        <div className="flex flex-col gap-1">
          <dt className="text-xs/4.5 text-text-muted">{t('shareholders.profile.profit')}</dt>
          <dd className="m-0">
            <Amount value={wallet.profit} tone="profit" size="md" className="font-bold" />
          </dd>
        </div>
      </dl>

      <dl className="m-0 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs/5">
        <div className="flex items-baseline gap-1.5">
          <dt className="text-text-muted">{t('shareholders.profile.reserved')}</dt>
          <dd className="m-0">
            <Amount value={reserved} tone="neutral" size="sm" />
          </dd>
        </div>
        <div className="flex items-baseline gap-1.5">
          <dt className="text-text-muted">{t('shareholders.profile.available')}</dt>
          <dd className="m-0">
            <Amount value={available} tone="neutral" size="sm" className="font-semibold" />
          </dd>
        </div>
      </dl>
    </section>
  );
}
