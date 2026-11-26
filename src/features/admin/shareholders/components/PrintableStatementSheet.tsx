import { useTranslation } from 'react-i18next';
import { formatAmount } from '@/ui';
import { currencyLabel } from '@/utils';
import { currencyLongName } from '../services/shareholderDetailsApi.ts';
import type { PrintableStatementData } from '../types/shareholderDetails.types.ts';

interface PrintableStatementSheetProps {
  statement: PrintableStatementData;
}

/**
 * قالب كشف الحساب الرسمي (A4 PDF) بالمظهر الفاتح دائمًا للطباعة والحفظ:
 * الرأس، بيانات المساهم، ملخص (الافتتاحي، حركات الفترة، الختامي)، الجدول بعمود الرقم الآلي ورقم المستند والرصيد، والشرح والتذييل.
 */
export function PrintableStatementSheet({ statement }: PrintableStatementSheetProps) {
  const { t, i18n } = useTranslation();
  const unit = currencyLabel(statement.currency);
  const currencyDisplay = `${currencyLongName(statement.currency, i18n.language)} (${statement.currency})`;

  const fmt = (v: string) => formatAmount(v).text;

  return (
    <article
      aria-label={t('shareholders.details.printSheet.title')}
      className="statement-a4-sheet mx-auto w-full max-w-[820px] rounded-md border border-[#E5E2EB] bg-white p-5 text-[#1E1A24] shadow-card sm:p-8 print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none"
    >
      {/* الرأس العلوي: اسم الشركة + عنوان الكشف والفترة */}
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5E2EB] pb-4">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-sm bg-[#F5C518] text-lg font-bold text-[#1E1A24]"
          >
            {t('common.appName').charAt(0)}
          </span>
          <div className="flex flex-col">
            <strong className="text-base/6 font-bold text-[#1E1A24]">
              {t('shareholders.details.printSheet.companyName')}
            </strong>
            <span className="text-xs/4.5 text-[#6B6478]">
              {t('shareholders.details.printSheet.viaBrand')}
            </span>
          </div>
        </div>

        <div className="flex flex-col items-start text-start sm:items-end sm:text-end">
          <h2 className="m-0 text-xl/7 font-bold text-[#1E1A24]">
            {t('shareholders.details.printSheet.title')}
          </h2>
          <span className="text-xs/5 text-[#6B6478]">
            {t('shareholders.details.printSheet.period', {
              from: statement.from,
              to: statement.to,
            })}
          </span>
        </div>
      </header>

      {/* شريط بيانات المساهم والإصدار */}
      <dl className="m-0 grid grid-cols-1 gap-3 border-b border-[#E5E2EB] py-4 text-xs/5 sm:grid-cols-3">
        <div className="flex flex-col gap-2">
          <div>
            <dt className="text-[11px] text-[#6B6478]">
              {t('shareholders.details.printSheet.shareholderName')}
            </dt>
            <dd className="m-0 font-semibold text-[#1E1A24]">{statement.shareholderName}</dd>
          </div>
          <div>
            <dt className="text-[11px] text-[#6B6478]">
              {t('shareholders.details.printSheet.joinedAt')}
            </dt>
            <dd className="m-0 font-medium text-[#1E1A24]">
              <bdi dir="ltr" className="tabular-nums">{statement.joinedAt}</bdi>
            </dd>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <div>
            <dt className="text-[11px] text-[#6B6478]">
              {t('shareholders.details.printSheet.accountNumber')}
            </dt>
            <dd className="m-0 font-semibold text-[#1E1A24]">
              <bdi dir="ltr" className="tabular-nums">{statement.accountNumber}</bdi>
            </dd>
          </div>
          <div>
            <dt className="text-[11px] text-[#6B6478]">
              {t('shareholders.details.printSheet.issuedAt')}
            </dt>
            <dd className="m-0 font-medium text-[#1E1A24]">
              <bdi dir="ltr" className="tabular-nums">{statement.issuedAt}</bdi>
            </dd>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <div>
            <dt className="text-[11px] text-[#6B6478]">
              {t('shareholders.details.printSheet.currency')}
            </dt>
            <dd className="m-0 font-semibold text-[#1E1A24]">{currencyDisplay}</dd>
          </div>
          <div>
            <dt className="text-[11px] text-[#6B6478]">
              {t('shareholders.details.printSheet.issuedBy')}
            </dt>
            <dd className="m-0 font-medium text-[#1E1A24]">{statement.issuedBy}</dd>
          </div>
        </div>
      </dl>

      {/* ملخص الأرصدة (افتتاحي · حركات الفترة · ختامي) */}
      <div className="my-4 grid grid-cols-1 gap-3 rounded-sm bg-[#F7F6FA] p-3.5 text-xs/5 sm:grid-cols-3">
        <div className="flex flex-col gap-1">
          <span className="text-[11px] font-semibold text-[#6B6478]">
            {t('shareholders.details.printSheet.openingTitle', { date: statement.from })}
          </span>
          <div className="flex justify-between gap-2">
            <span className="text-[#6B6478]">{t('shareholders.details.printSheet.capital')}</span>
            <bdi dir="ltr" className="font-semibold tabular-nums">{fmt(statement.openingCapital)}</bdi>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-[#6B6478]">{t('shareholders.details.printSheet.availableProfit')}</span>
            <bdi dir="ltr" className="font-semibold tabular-nums">{fmt(statement.openingProfit)}</bdi>
          </div>
        </div>

        <div className="flex flex-col gap-1 border-[#E5E2EB] sm:border-x sm:px-3">
          <span className="text-[11px] font-semibold text-[#6B6478]">
            {t('shareholders.details.printSheet.periodTitle')}
          </span>
          <div className="flex justify-between gap-2">
            <span className="text-[#6B6478]">{t('shareholders.details.printSheet.capitalDeposits')}</span>
            <bdi dir="ltr" className="font-semibold text-[#8A6D3B] tabular-nums">
              +{fmt(statement.periodCapitalDeposits)}
            </bdi>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-[#6B6478]">{t('shareholders.details.printSheet.distributedProfits')}</span>
            <bdi dir="ltr" className="font-semibold text-[#166534] tabular-nums">
              +{fmt(statement.periodDistributedProfits)}
            </bdi>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-[#6B6478]">{t('shareholders.details.printSheet.withdrawals')}</span>
            <bdi dir="ltr" className="font-semibold tabular-nums">{fmt(statement.periodWithdrawals)}</bdi>
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-[11px] font-semibold text-[#6B6478]">
            {t('shareholders.details.printSheet.closingTitle', { date: statement.to })}
          </span>
          <div className="flex justify-between gap-2">
            <span className="text-[#6B6478]">{t('shareholders.details.printSheet.capital')}</span>
            <bdi dir="ltr" className="font-semibold tabular-nums">{fmt(statement.closingCapital)}</bdi>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-[#6B6478]">{t('shareholders.details.printSheet.availableProfit')}</span>
            <bdi dir="ltr" className="font-semibold tabular-nums">{fmt(statement.closingProfit)}</bdi>
          </div>
          <div className="mt-0.5 flex justify-between gap-2 border-t border-[#E5E2EB] pt-1 font-bold text-[#1E1A24]">
            <span>{t('shareholders.details.printSheet.totalBalance')}</span>
            <bdi dir="ltr" className="tabular-nums">{fmt(statement.closingTotal)}</bdi>
          </div>
        </div>
      </div>

      {/* جدول كشف الحساب الرسمي برأس بنفسجي داكن يتكرر في كل صفحة عند الطباعة */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-xs/5">
          <thead className="print:[display:table-header-group]">
            <tr className="bg-[#231438] text-white">
              <th className="px-2.5 py-2 text-start font-semibold whitespace-nowrap">
                {t('shareholders.details.printSheet.serialNo')}
              </th>
              <th className="px-2.5 py-2 text-start font-semibold whitespace-nowrap">
                {t('shareholders.details.printSheet.documentNo')}
              </th>
              <th className="px-2.5 py-2 text-start font-semibold whitespace-nowrap">
                {t('shareholders.details.printSheet.date')}
              </th>
              <th className="px-2.5 py-2 text-start font-semibold">
                {t('shareholders.details.printSheet.narration')}
              </th>
              <th className="px-2.5 py-2 text-end font-semibold whitespace-pre-line">
                {t('shareholders.details.printSheet.debit')}
              </th>
              <th className="px-2.5 py-2 text-end font-semibold whitespace-pre-line">
                {t('shareholders.details.printSheet.credit')}
              </th>
              <th className="px-2.5 py-2 text-end font-semibold whitespace-pre-line">
                {t('shareholders.details.printSheet.balanceAfter')}
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[#ECE9F2]">
            {/* صف الرصيد الافتتاحي */}
            <tr className="bg-[#FAF9FC]">
              <td className="px-2.5 py-2 text-[#6B6478]">—</td>
              <td className="px-2.5 py-2 text-[#6B6478]">—</td>
              <td className="px-2.5 py-2">
                <bdi dir="ltr" className="tabular-nums text-[#6B6478]">{statement.from}</bdi>
              </td>
              <td className="px-2.5 py-2">
                <div className="font-semibold text-[#1E1A24]">
                  {t('shareholders.details.printSheet.openingRowTitle')}
                </div>
                <div className="text-[11px] text-[#6B6478]">
                  {t('shareholders.details.printSheet.openingRowSub')}
                </div>
              </td>
              <td className="px-2.5 py-2 text-end text-[#6B6478]">—</td>
              <td className="px-2.5 py-2 text-end text-[#6B6478]">—</td>
              <td className="px-2.5 py-2 text-end font-semibold">
                <bdi dir="ltr" className="tabular-nums">{fmt(statement.openingTotal)}</bdi>
              </td>
            </tr>

            {/* صفوف الحركات */}
            {statement.rows.map((row) => (
              <tr key={row.id}>
                <td className="px-2.5 py-2.5 align-top">
                  <bdi dir="ltr" className="tabular-nums text-[#6B6478]">{row.serialNo}</bdi>
                </td>
                <td className="px-2.5 py-2.5 align-top whitespace-nowrap">
                  <bdi dir="ltr" className="tabular-nums text-[#4B4359]">{row.documentNo}</bdi>
                </td>
                <td className="px-2.5 py-2.5 align-top whitespace-nowrap">
                  <bdi dir="ltr" className="tabular-nums text-[#4B4359]">{row.effectiveDate}</bdi>
                </td>
                <td className="px-2.5 py-2.5 align-top">
                  <div className="font-medium text-[#1E1A24]">{row.narration}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-[#6B6478]">
                    <span
                      className={
                        row.bucket === 'capital'
                          ? 'rounded-xs bg-[#F5EFE2] px-1.5 py-0.5 font-medium text-[#8A6D3B]'
                          : 'rounded-xs bg-[#E8F5EE] px-1.5 py-0.5 font-medium text-[#166534]'
                      }
                    >
                      {row.bucket === 'capital'
                        ? t('shareholders.details.printSheet.bucketCapital')
                        : t('shareholders.details.printSheet.bucketProfit')}
                    </span>
                    <span>{t('shareholders.details.printSheet.recordedBy', { name: row.createdBy })}</span>
                  </div>
                </td>
                <td className="px-2.5 py-2.5 align-top text-end whitespace-nowrap">
                  {row.debit ? (
                    <bdi dir="ltr" className="font-semibold text-[#B91C1C] tabular-nums">
                      {fmt(row.debit)}
                    </bdi>
                  ) : null}
                </td>
                <td className="px-2.5 py-2.5 align-top text-end whitespace-nowrap">
                  {row.credit ? (
                    <bdi dir="ltr" className="font-semibold text-[#166534] tabular-nums">
                      {fmt(row.credit)}
                    </bdi>
                  ) : null}
                </td>
                <td className="px-2.5 py-2.5 align-top text-end whitespace-nowrap font-semibold">
                  <bdi dir="ltr" className="tabular-nums">{fmt(row.balanceAfter)}</bdi>
                </td>
              </tr>
            ))}

            {/* صف مجموع حركات الفترة */}
            <tr className="bg-[#FAF9FC] font-semibold">
              <td colSpan={4} className="px-2.5 py-2 text-[#1E1A24]">
                {t('shareholders.details.printSheet.totalsRow', { count: statement.rows.length })}
              </td>
              <td className="px-2.5 py-2 text-end">
                <bdi dir="ltr" className="tabular-nums">{fmt(statement.debitTotal)}</bdi>
              </td>
              <td className="px-2.5 py-2 text-end">
                <bdi dir="ltr" className="tabular-nums">{fmt(statement.creditTotal)}</bdi>
              </td>
              <td className="px-2.5 py-2 text-end text-[#6B6478]">—</td>
            </tr>

            {/* صف الرصيد الختامي */}
            <tr className="bg-[#F3F1F8] font-bold">
              <td className="px-2.5 py-2 text-[#6B6478]">—</td>
              <td className="px-2.5 py-2 text-[#6B6478]">—</td>
              <td className="px-2.5 py-2">
                <bdi dir="ltr" className="tabular-nums text-[#6B6478]">{statement.to}</bdi>
              </td>
              <td className="px-2.5 py-2">
                <div>{t('shareholders.details.printSheet.closingRowTitle')}</div>
                <div className="text-[11px] font-normal text-[#6B6478]">
                  {t('shareholders.details.printSheet.closingRowSub')}
                </div>
              </td>
              <td className="px-2.5 py-2 text-end text-[#6B6478]">—</td>
              <td className="px-2.5 py-2 text-end text-[#6B6478]">—</td>
              <td className="px-2.5 py-2 text-end">
                <bdi dir="ltr" className="tabular-nums">{fmt(statement.closingTotal)}</bdi>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* السطر التوضيحي لمعنى الأعمدة */}
      <p className="m-0 mt-4 border-t border-[#E5E2EB] pt-3 text-[11px]/5 text-[#6B6478]">
        {t('shareholders.details.printSheet.legend')}
      </p>

      {/* تذييل الصفحة والمرجع */}
      <footer className="mt-6 flex flex-wrap items-end justify-between gap-2 border-t border-[#E5E2EB] pt-3 text-[11px]/4.5 text-[#6B6478]">
        <div className="flex flex-col gap-0.5">
          <span>{t('shareholders.details.printSheet.footerNote', { currency: unit })}</span>
          <span>
            {t('shareholders.details.printSheet.statementRef', { ref: statement.statementRef })}
          </span>
        </div>
        <span>{t('shareholders.details.printSheet.pageOf')}</span>
      </footer>
    </article>
  );
}
