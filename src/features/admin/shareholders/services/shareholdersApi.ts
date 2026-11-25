import { env } from '@/configs/env';
import { MOCK_SHAREHOLDERS_EMPTY, MOCK_SHAREHOLDERS_OVERVIEW } from '../mocks/shareholders.mock.ts';
import type { ShareholdersOverviewData, ShareholdersScenario } from '../types/shareholders.types.ts';

export async function getShareholdersOverview(
  scenario: ShareholdersScenario = 'default',
): Promise<ShareholdersOverviewData> {
  if (!env.useMocks) {
    throw new Error('Shareholders API is not connected yet');
  }
  return scenario === 'empty' ? MOCK_SHAREHOLDERS_EMPTY : MOCK_SHAREHOLDERS_OVERVIEW;
}
