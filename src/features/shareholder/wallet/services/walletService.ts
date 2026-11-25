import { env } from '@/configs/env';
import { addAmounts, subtractAmounts } from '@/features/shareholder/requests/utils/moneyMath';
import { MOCK_NOTIFICATIONS, MOCK_OPEN_CAPITAL_REQUEST, MOCK_PORTFOLIO } from '../mocks/wallet.mock.ts';
import type { OpenCapitalRequest, PortfolioSummary, ShareholderNotification } from '../types/wallet.types.ts';

const delay = (ms = 350) => new Promise((r) => setTimeout(r, ms));

function clonePortfolio(p: PortfolioSummary): PortfolioSummary {
  return {
    ...p,
    monthlyProfits: p.monthlyProfits.map((m) => ({ ...m })),
    movements: p.movements.map((m) => ({ ...m })),
    pendingWithdrawal: p.pendingWithdrawal ? { ...p.pendingWithdrawal } : null,
    openCapitalRequest: p.openCapitalRequest ? { ...p.openCapitalRequest } : null,
  };
}

let portfolio: PortfolioSummary = clonePortfolio(MOCK_PORTFOLIO);
let notifications: ShareholderNotification[] = MOCK_NOTIFICATIONS.map((n) => ({ ...n }));

export function resetWalletMockState() {
  portfolio = clonePortfolio(MOCK_PORTFOLIO);
  notifications = MOCK_NOTIFICATIONS.map((n) => ({ ...n }));
}

/** يحدّث حالة المحفظة الوهمية عند إرسال طلب سحب ربح (حجز فوري + إشعار) */
export function recordMockProfitWithdrawal(amount: string, reference: string) {
  portfolio = {
    ...portfolio,
    reserved: addAmounts(portfolio.reserved, amount),
    availableToWithdraw: subtractAmounts(portfolio.availableToWithdraw, amount),
    pendingWithdrawal: { amount, reference, kind: 'profit' },
  };
  notifications = [
    {
      id: `n-${Date.now()}`,
      kind: 'request',
      title: 'طلبك قيد المراجعة',
      body: `${reference} · ${amount} ${portfolio.currency} سحب ربح.`,
      timeLabel: 'الآن',
      read: false,
    },
    ...notifications,
  ];
}

/** يحدّث حالة المحفظة الوهمية عند إرسال طلب إضافة الربح لرأس المال (حجز فوري من الربح + إشعار) */
export function recordMockReinvest(amount: string, reference: string) {
  portfolio = {
    ...portfolio,
    reserved: addAmounts(portfolio.reserved, amount),
    availableToWithdraw: subtractAmounts(portfolio.availableToWithdraw, amount),
  };
  notifications = [
    {
      id: `n-${Date.now()}`,
      kind: 'request',
      title: 'طلبك قيد المراجعة',
      body: `${reference} · ${amount} ${portfolio.currency} إضافة لرأس المال.`,
      timeLabel: 'الآن',
      read: false,
    },
    ...notifications,
  ];
}

/** يحدّث حالة المحفظة الوهمية عند إرسال طلب سحب رأس مال (فتح طلب رأس مال قائم + إشعار) */
export function recordMockCapitalWithdrawal(openRequest: OpenCapitalRequest) {
  portfolio = {
    ...portfolio,
    openCapitalRequest: { ...openRequest },
    pendingWithdrawal: { amount: openRequest.amount, reference: openRequest.reference, kind: 'capital' },
  };
  notifications = [
    {
      id: `n-${Date.now()}`,
      kind: 'request',
      title: 'طلبك قيد المراجعة',
      body: `${openRequest.reference} · ${openRequest.amount} ${openRequest.currency} سحب رأس مال.`,
      timeLabel: 'الآن',
      read: false,
    },
    ...notifications,
  ];
}

export function getPreviewOpenCapitalRequest(): OpenCapitalRequest {
  return { ...MOCK_OPEN_CAPITAL_REQUEST };
}

/** يفكّ الحجز في المحفظة الوهمية عند إلغاء طلب من شاشة «طلباتي» */
export function releaseMockCancelledRequest(kind: 'profit_withdrawal' | 'reinvest' | 'capital_withdrawal', amount: string, reference: string) {
  if (kind === 'capital_withdrawal') {
    portfolio = {
      ...portfolio,
      openCapitalRequest: portfolio.openCapitalRequest?.reference === reference ? null : portfolio.openCapitalRequest,
      pendingWithdrawal: portfolio.pendingWithdrawal?.reference === reference ? null : portfolio.pendingWithdrawal,
    };
  } else {
    portfolio = {
      ...portfolio,
      reserved: subtractAmounts(portfolio.reserved, amount),
      availableToWithdraw: addAmounts(portfolio.availableToWithdraw, amount),
      pendingWithdrawal: portfolio.pendingWithdrawal?.reference === reference ? null : portfolio.pendingWithdrawal,
    };
  }
}

/** معاينة الحالات بدون خادم: ?preview=empty */
function previewMode(): string | null {
  return typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('preview');
}

export async function getPortfolio(): Promise<PortfolioSummary> {
  if (!env.useMocks) throw new Error('GET /app/wallet غير موصول بعد'); // TODO: GET /app/wallet
  await delay();
  if (previewMode() === 'empty') {
    return {
      ...MOCK_PORTFOLIO,
      total: '0.00',
      capital: '0.00',
      profit: '0.00',
      reserved: '0.00',
      availableToWithdraw: '0.00',
      profitPercent: '0',
      monthlyProfits: [],
      monthlyProfitsTotal: '0.00',
      newDistributionToday: false,
      movements: [],
      pendingWithdrawal: null,
      openCapitalRequest: null,
    };
  }
  return clonePortfolio(portfolio);
}

export async function getNotifications(): Promise<ShareholderNotification[]> {
  if (!env.useMocks) throw new Error('GET /app/notifications غير موصول بعد'); // TODO: GET /app/notifications
  await delay(150);
  return notifications.map((n) => ({ ...n }));
}

export async function markAllNotificationsRead(): Promise<void> {
  if (!env.useMocks) throw new Error('POST /app/notifications/read-all غير موصول بعد'); // TODO
  await delay(100);
  notifications = notifications.map((n) => ({ ...n, read: true }));
}
