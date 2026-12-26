import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { formatAmount } from '@/ui';
import type { DistributionPreviewSummary, ProfitDistributionDraft } from '../types/profits.types.ts';
import './distribution.print.css';

interface PrintableDistributionProps {
  code: string;
  companyName: string;
  approvedBy: string;
  approvedAt: string;
  draft: ProfitDistributionDraft;
  summary: DistributionPreviewSummary;
}

const TH = 'border-b border-[#C9D2E3] px-2 py-2 text-start font-semibold';
const TD = 'border-b border-[#E2E7F1] px-2 py-2';

/** ورقة A4 لتفاصيل توزيع معتمد. تظهر عند الطباعة فقط، وبألوان فاتحة ثابتة مهما كان الوضع */
export function PrintableDistribution({ code, companyName, approvedBy, approvedAt, draft, summary }: PrintableDistributionProps) {
  const { t, i18n } = useTranslation();
  const usd = (value: string) => <bdi dir="ltr" className="whitespace-nowrap tabular-nums">{formatAmount(value).text} USD</bdi>;
  const ltr = (value: string) => <bdi dir="ltr" className="tabular-nums">{value}</bdi>;
  const details = [
    [t('profits.approved.codeLabel'), ltr(code)],
    [t('profits.step4.rows.distributionDate'), ltr(draft.distributionDate)],
    [t('profits.step4.rows.externalProfit'), usd(summary.externalAmount)],
    [t('profits.step4.rows.distributionPercent'), ltr(`${summary.percentDisplay}%`)],
    [t('profits.step4.distributed'), usd(summary.allocatedToSelected)],
    [t('profits.step4.retained'), usd(summary.totalCompanyRemainder)],
    [t('profits.step4.rows.capitalMethod'), t(draft.capitalMethod === 'snapshot' ? 'profits.step4.methodSnapshotShort' : 'profits.step4.methodDailyAverageShort')],
    [t('profits.step4.rows.exchangeRates'), ltr(`EUR ${draft.exchangeRates.EUR} · GOLD ${draft.exchangeRates.GOLD}`)],
    [t('profits.history.approvedBy'), approvedBy],
    [t('profits.print.approvedAt'), ltr(approvedAt)],
  ] as const;
  const rows = summary.rows.filter((r) => r.included);

  return createPortal(
    <article dir={i18n.dir()} className="distribution-print hidden bg-white text-[13px]/5 text-[#1C2129] print:block">
      <header className="flex items-center justify-between gap-4 border-b-2 border-[#1C2129] pb-3">
        <strong className="text-lg/7">{companyName}</strong>
        <h1 className="m-0 text-xl/7 font-bold">{t('profits.print.title')}</h1>
      </header>

      <dl className="m-0 grid grid-cols-2 gap-x-8 py-4">
        {details.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3 border-b border-[#E2E7F1] py-1.5">
            <dt className="text-[#434950]">{label}</dt>
            <dd className="m-0 font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      {draft.note && <p className="mt-0 mb-4"><span className="text-[#434950]">{t('profits.step4.rows.note')}: </span>{draft.note}</p>}

      <table className="w-full border-collapse text-xs/5">
        <thead>
          <tr className="bg-[#F5F7FB]">
            <th className={TH}>#</th>
            <th className={TH}>{t('profits.step3.columns.shareholder')}</th>
            <th className={TH}>{t('profits.step3.columns.approvedCapital')}</th>
            <th className={TH}>{t('profits.step3.columns.ratio')}</th>
            <th className={TH}>{t('profits.step3.columns.share')}</th>
            <th className={TH}>{t('profits.step3.columns.note')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={row.shareholder.id}>
              <td className={TD}>{i + 1}</td>
              <td className={TD}><span className="font-semibold">{row.shareholder.name}</span> {ltr(row.shareholder.accountNumber)}</td>
              <td className={TD}>{usd(row.capitalUsd)}</td>
              <td className={TD}>{ltr(row.ratioPercentText)}</td>
              <td className={`${TD} font-semibold`}>{usd(row.shareAmount)}</td>
              <td className={TD}>{row.customNote ?? t('profits.step3.generalNoteLabel')}</td>
            </tr>
          ))}
          <tr className="bg-[#F5F7FB] font-bold">
            <td className={TD} colSpan={4}>{t('profits.print.total', { total: rows.length })}</td>
            <td className={TD}>{usd(summary.allocatedToSelected)}</td>
            <td className={TD} />
          </tr>
        </tbody>
      </table>
    </article>,
    document.body,
  );
}
