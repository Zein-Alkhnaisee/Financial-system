import { env } from '@/configs/env';
import { MOCK_PLATFORM_COMPANIES } from '../mocks/companies.mock.ts';
import type { PlatformCompaniesOverview } from '../types/companies.types.ts';

const wait = (ms = 160) => new Promise((r) => setTimeout(r, ms));

/** TODO: GET /platform/companies */
export async function getPlatformCompanies(
  preview?: string | null,
): Promise<PlatformCompaniesOverview> {
  if (!env.useMocks) {
    throw new Error('GET /platform/companies غير موصول بعد');
  }
  await wait();
  if (preview === 'error') {
    throw new Error('Platform companies preview error');
  }
  if (preview === 'empty') {
    return {
      totalCompanies: 0,
      activeCompanies: 0,
      suspendedCompanies: 0,
      totalShareholders: 0,
      totalAdmins: 0,
      companies: [],
    };
  }
  return {
    ...MOCK_PLATFORM_COMPANIES,
    companies: MOCK_PLATFORM_COMPANIES.companies.map((c) => ({ ...c })),
  };
}
