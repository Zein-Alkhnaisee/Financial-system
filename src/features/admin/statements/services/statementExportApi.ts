import { env } from '@/configs/env';
import { formatAmount } from '@/ui';
import { buildSimplePdf } from '../mocks/statementPdf.mock.ts';
import type { AccountStatementSummary, StatementPdfFile } from '../types/statements.types.ts';

const wait = (ms = 600) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * تصدير الكشف إلى PDF. العقد: يرجع ملفًا جاهزًا (اسم + Blob) أو يفشل بخطأ.
 * TODO: استبدال المحاكاة بطلب للـ Backend يرجع الـ PDF الرسمي.
 */
export async function exportStatementPdf(summary: AccountStatementSummary): Promise<StatementPdfFile> {
  if (!env.useMocks) throw new Error('statement-export-not-connected');
  await wait();
  const money = (amount: string) => {
    const f = formatAmount(amount);
    return `${f.negative ? '-' : ''}${f.text} ${summary.currency}`;
  };
  const blob = buildSimplePdf('Account Statement', [
    `Account: ${summary.shareholder.accountNumber}`,
    `Currency: ${summary.currency}`,
    `Period: ${summary.from} to ${summary.to}`,
    `Movements: ${summary.movementsCount}`,
    `Opening balance: ${money(summary.openingBalance)}`,
    `Credit (in): ${money(summary.totalCredit)}`,
    `Debit (out): ${money(summary.totalDebit)}`,
    `Closing balance: ${money(summary.closingBalance)}`,
  ]);
  return {
    filename: `كشف-حساب-${summary.shareholder.accountNumber}-${summary.currency}-${summary.to}.pdf`,
    blob,
  };
}
