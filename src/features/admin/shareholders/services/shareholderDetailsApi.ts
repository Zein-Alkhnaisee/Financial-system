import { env } from '@/configs/env';
import { addAmounts, subtractAmounts } from '@/features/shareholder/requests/utils/moneyMath';
import type { Currency } from '@/types/money';
import {
  getLiveMockShareholders,
  getMockAdjustments,
  getMockDeposits,
  getMockShareholderMeta,
} from './shareholdersApi.ts';
import type {
  PrintableStatementData,
  ShareholderDetailedWallet,
  ShareholderDetailsData,
  ShareholderProfileRequest,
  ShareholderStatementTx,
} from '../types/shareholderDetails.types.ts';
import type { ShareholderRecord } from '../types/shareholders.types.ts';

const wait = (ms = 180) => new Promise((r) => setTimeout(r, ms));

const CURRENCY_NAMES_AR: Record<Currency, string> = {
  USD: 'الدولار الأمريكي',
  EUR: 'اليورو',
  GOLD: 'الذهب',
};

const CURRENCY_NAMES_EN: Record<Currency, string> = {
  USD: 'US Dollar',
  EUR: 'Euro',
  GOLD: 'Gold',
};

export function currencyLongName(currency: Currency, lang: string): string {
  return lang === 'en' ? CURRENCY_NAMES_EN[currency] : CURRENCY_NAMES_AR[currency];
}

const RANA_REQUESTS: ShareholderProfileRequest[] = [
  {
    id: 'sh-req-412',
    reference: 'REQ-412',
    type: 'profit_withdrawal',
    status: 'pending',
    amount: '200.00',
    currency: 'USD',
    createdAt: '2026-11-21 14:05',
  },
  {
    id: 'sh-req-300',
    reference: 'REQ-300',
    type: 'profit_withdrawal',
    status: 'completed',
    amount: '300.00',
    currency: 'USD',
    createdAt: '2025-12-10 09:30',
    deliveryMethod: 'cash_office',
    deliveryReference: 'WDR-2025-000017',
    deliveredAt: '2025-12-10',
  },
];

const RANA_TRANSACTIONS: ShareholderStatementTx[] = [
  {
    id: 'tx-1042',
    serialNo: 1042,
    documentNo: 'DEP-2026-000318',
    effectiveDate: '2026-06-01',
    type: 'capital_deposit',
    bucket: 'capital',
    narration: 'إيداع دفعة ثانية حسب ملحق العقد',
    currency: 'USD',
    debit: null,
    credit: '4000.00',
    balanceAfter: '12610.85',
    createdBy: 'رامي عيسى',
  },
  {
    id: 'tx-1107',
    serialNo: 1107,
    documentNo: 'DIST-2026-0009',
    effectiveDate: '2026-10-01',
    type: 'profit_distributed',
    bucket: 'profit',
    narration: 'توزيع أرباح شهر أيلول 2026',
    currency: 'USD',
    debit: null,
    credit: '104.95',
    balanceAfter: '12715.80',
    createdBy: 'سامر خليل',
  },
  {
    id: 'tx-1161',
    serialNo: 1161,
    documentNo: 'DIST-2026-0010',
    effectiveDate: '2026-11-01',
    type: 'profit_distributed',
    bucket: 'profit',
    narration: 'أرباح تشرين الأول 2026، محسوبة من تاريخ الإيداع الثاني',
    currency: 'USD',
    debit: null,
    credit: '118.40',
    balanceAfter: '12834.20',
    createdBy: 'سامر خليل',
  },
];

function buildRequestsFor(sh: ShareholderRecord): ShareholderProfileRequest[] {
  if (sh.id === 'sh-2') return RANA_REQUESTS.map((r) => ({ ...r }));
  if (sh.id === 'sh-1') {
    return [
      {
        id: 'sh-req-411',
        reference: 'REQ-411',
        type: 'reinvest',
        status: 'pending',
        amount: '1500.00',
        currency: 'USD',
        createdAt: '2026-11-21 09:40',
      },
    ];
  }
  if (sh.id === 'sh-4') {
    return [
      {
        id: 'sh-req-401',
        reference: 'REQ-401',
        type: 'capital_withdrawal',
        status: 'approved',
        amount: '5000.00',
        currency: 'EUR',
        createdAt: '2026-11-08 13:30',
        dueDate: '2026-12-10',
        daysRemaining: 18,
      },
    ];
  }
  if (sh.id === 'sh-5') {
    return [
      {
        id: 'sh-req-405',
        reference: 'REQ-405',
        type: 'profit_withdrawal',
        status: 'approved',
        amount: '1000.00',
        currency: 'USD',
        createdAt: '2026-11-19 11:10',
      },
    ];
  }
  if (sh.id === 'sh-6') {
    return [
      {
        id: 'sh-req-398',
        reference: 'REQ-398',
        type: 'capital_withdrawal',
        status: 'ready',
        amount: '5000.00',
        currency: 'USD',
        createdAt: '2026-10-18 10:00',
        dueDate: '2026-11-19',
        daysRemaining: 0,
      },
    ];
  }
  return [];
}

/** الحركات الأساسية، ثم إيداعات الجلسة الحالية فوقها */
function buildTransactionsFor(sh: ShareholderRecord): ShareholderStatementTx[] {
  const deposits = getMockDeposits(sh.id);
  const adjustments = getMockAdjustments(sh.id);
  // رصيد المحافظ قبل حركات الجلسة، حتى لا تُحتسب مرتين
  const wallets = sh.wallets.map((w) => {
    let { capital, profit } = w;
    for (const d of deposits) {
      if (d.currency === w.currency) capital = subtractAmounts(capital, d.amount);
    }
    for (const a of adjustments) {
      if (a.currency !== w.currency) continue;
      const revert = a.direction === 'credit' ? subtractAmounts : addAmounts;
      if (a.bucket === 'capital') capital = revert(capital, a.amount);
      else profit = revert(profit, a.amount);
    }
    return { ...w, capital, profit };
  });
  const list = buildBaseTransactions({ ...sh, wallets });
  const balances = new Map<Currency, string>(
    wallets.map((w) => [w.currency, addAmounts(w.capital, w.profit)]),
  );
  deposits.forEach((d, i) => {
    const balance = addAmounts(balances.get(d.currency) ?? '0.00', d.amount);
    balances.set(d.currency, balance);
    list.push({
      id: `tx-dep-${sh.id}-${i}`,
      serialNo: (list[list.length - 1]?.serialNo ?? 1161) + 1,
      documentNo: `DEP-${d.date.slice(0, 4)}-${String(401 + i).padStart(6, '0')}`,
      effectiveDate: d.date,
      type: 'capital_deposit',
      bucket: 'capital',
      narration: d.note,
      currency: d.currency,
      debit: null,
      credit: d.amount,
      balanceAfter: balance,
      createdBy: d.createdBy,
    });
  });
  adjustments.forEach((a, i) => {
    const apply = a.direction === 'credit' ? addAmounts : subtractAmounts;
    const balance = apply(balances.get(a.currency) ?? '0.00', a.amount);
    balances.set(a.currency, balance);
    list.push({
      id: `tx-adj-${sh.id}-${i}`,
      serialNo: (list[list.length - 1]?.serialNo ?? 1161) + 1,
      documentNo: `ADJ-${a.date.slice(0, 4)}-${String(i + 1).padStart(4, '0')}`,
      effectiveDate: a.date,
      type: 'adjustment',
      bucket: a.bucket,
      narration: a.reason,
      currency: a.currency,
      debit: a.direction === 'debit' ? a.amount : null,
      credit: a.direction === 'credit' ? a.amount : null,
      balanceAfter: balance,
      createdBy: a.createdBy,
    });
  });
  return list;
}

function buildBaseTransactions(sh: ShareholderRecord): ShareholderStatementTx[] {
  if (sh.id === 'sh-2') return RANA_TRANSACTIONS.map((t) => ({ ...t }));
  const primary = sh.wallets[0];
  if (!primary || primary.capital === '0.00') return [];
  const meta = getMockShareholderMeta(sh.id);
  const depositDate = meta?.initialDepositDate ?? sh.joinedAt;
  const createdBy = meta?.addedBy ?? 'سامر خليل';
  const list: ShareholderStatementTx[] = [
    {
      id: `tx-init-${sh.id}`,
      serialNo: 1001,
      documentNo: `DEP-${depositDate.slice(0, 4)}-0001${sh.id.replace(/\D/g, '') || '1'}`,
      effectiveDate: depositDate,
      type: 'capital_deposit',
      bucket: 'capital',
      narration: 'إيداع رأس المال الافتتاحي',
      currency: primary.currency,
      debit: null,
      credit: primary.capital,
      balanceAfter: primary.capital,
      createdBy,
    },
  ];
  if (primary.profit !== '0.00') {
    list.push({
      id: `tx-prof-${sh.id}`,
      serialNo: 1162,
      documentNo: 'DIST-2026-0010',
      effectiveDate: '2026-11-01',
      type: 'profit_distributed',
      bucket: 'profit',
      narration: 'توزيع أرباح تشرين الأول 2026',
      currency: primary.currency,
      debit: null,
      credit: primary.profit,
      balanceAfter: addAmounts(primary.capital, primary.profit),
      createdBy,
    });
  }
  return list;
}

function buildDetailedWallets(
  sh: ShareholderRecord,
  requests: ShareholderProfileRequest[],
): ShareholderDetailedWallet[] {
  return sh.wallets.map((w) => {
    let reservedProfit = '0.00';
    let reservedCapital = '0.00';
    for (const r of requests) {
      if (r.currency !== w.currency) continue;
      if (r.status !== 'pending' && r.status !== 'approved' && r.status !== 'ready') continue;
      if (r.type === 'capital_withdrawal') {
        reservedCapital = addAmounts(reservedCapital, r.amount);
      } else {
        reservedProfit = addAmounts(reservedProfit, r.amount);
      }
    }
    const withdrawable = subtractAmounts(w.profit, reservedProfit);
    const totalBalance = addAmounts(w.capital, w.profit);
    return {
      currency: w.currency,
      capital: w.capital,
      profit: w.profit,
      reservedProfit,
      reservedCapital,
      withdrawable,
      totalBalance,
      lastMovementLabel: '12 نوفمبر 2026',
    };
  });
}

/** TODO: GET /admin/shareholders/:id + /requests + /transactions */
export async function getShareholderDetails(
  shareholderId: string,
): Promise<ShareholderDetailsData | null> {
  if (!env.useMocks) throw new Error('GET /admin/shareholders/:id غير موصول بعد');
  await wait();
  const found = getLiveMockShareholders().find((s) => s.id === shareholderId);
  if (!found) return null;

  const meta = getMockShareholderMeta(found.id);
  const requests = buildRequestsFor(found);
  const transactions = buildTransactionsFor(found);
  const wallets = buildDetailedWallets(found, requests);

  return {
    shareholder: {
      ...found,
      wallets: found.wallets.map((w) => ({ ...w })),
    },
    addedBy: meta?.addedBy ?? 'سامر خليل',
    wallets,
    requests,
    transactions,
  };
}

/** يبني بيانات ورقة كشف الحساب A4 القابلة للطباعة والحفظ كـ PDF بعمليات نصية دقيقة (BigInt) */
export function buildPrintableStatement(
  details: ShareholderDetailsData,
  currency: Currency,
  from: string,
  to: string,
  issuedBy: string,
): PrintableStatementData {
  const wallet = details.wallets.find((w) => w.currency === currency);
  const rows = details.transactions.filter(
    (tx) =>
      tx.currency === currency &&
      (!from || tx.effectiveDate >= from) &&
      (!to || tx.effectiveDate <= to),
  );

  let periodCapitalDeposits = '0.00';
  let periodDistributedProfits = '0.00';
  let periodWithdrawals = '0.00';
  let debitTotal = '0.00';
  let creditTotal = '0.00';

  for (const r of rows) {
    if (r.credit) {
      creditTotal = addAmounts(creditTotal, r.credit);
      if (r.type === 'capital_deposit' || r.type === 'profit_reinvest') {
        periodCapitalDeposits = addAmounts(periodCapitalDeposits, r.credit);
      } else if (r.type === 'profit_distributed') {
        periodDistributedProfits = addAmounts(periodDistributedProfits, r.credit);
      }
    }
    if (r.debit) {
      debitTotal = addAmounts(debitTotal, r.debit);
      periodWithdrawals = addAmounts(periodWithdrawals, r.debit);
    }
  }

  const closingCapital = wallet?.capital ?? '0.00';
  const closingProfit = wallet?.profit ?? '0.00';
  const closingTotal = addAmounts(closingCapital, closingProfit);
  const openingCapital = subtractAmounts(closingCapital, periodCapitalDeposits);
  const openingProfit = subtractAmounts(closingProfit, periodDistributedProfits);
  const openingTotal = addAmounts(openingCapital, openingProfit);

  const compactTo = (to || '2026-11-18').replace(/-/g, '');
  return {
    statementRef: `ST-${details.shareholder.accountNumber}-${compactTo}-1042`,
    shareholderName: details.shareholder.name,
    accountNumber: details.shareholder.accountNumber,
    joinedAt: details.shareholder.joinedAt,
    currency,
    from: from || details.shareholder.joinedAt,
    to: to || '2026-11-18',
    issuedAt: '2026-11-18 10:42',
    issuedBy,
    openingCapital,
    openingProfit,
    openingTotal,
    periodCapitalDeposits,
    periodDistributedProfits,
    periodWithdrawals,
    closingCapital,
    closingProfit,
    closingTotal,
    debitTotal,
    creditTotal,
    rows,
  };
}
