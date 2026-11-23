import { env } from '@/configs/env';
import { MOCK_DASHBOARD, MOCK_DASHBOARD_EMPTY } from '../mocks/dashboard.mock.ts';
import type { DashboardData } from '../types/dashboard.types.ts';

export type DashboardScenario = 'empty';

const wait = (ms = 500) => new Promise((resolve) => setTimeout(resolve, ms));

// TODO(F9): ربط الدالة بالـ API الفعلي. بدونه (VITE_USE_MOCKS=false) تفشل بخطأ.
// الـ API الحقيقي يرجّع الأرقام مفصولة لكل عملة، والمبالغ نصوصًا.
export async function getDashboard(scenario?: DashboardScenario): Promise<DashboardData> {
  if (!env.useMocks) throw new Error('dashboard-api-not-connected');
  await wait();
  return scenario === 'empty' ? MOCK_DASHBOARD_EMPTY : MOCK_DASHBOARD;
}
