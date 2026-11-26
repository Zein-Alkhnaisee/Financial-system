import { env } from '@/configs/env';
import { MOCK_AUDIT_LOGS } from '../mocks/auditLogs.mock.ts';
import type { AuditLogsResponse } from '../types/auditLogs.types.ts';

const wait = (ms = 160) => new Promise((r) => setTimeout(r, ms));

/** TODO: GET /admin/audit-logs */
export async function getAuditLogs(
  preview?: string | null,
): Promise<AuditLogsResponse> {
  if (!env.useMocks) {
    throw new Error('GET /admin/audit-logs غير موصول بعد');
  }
  await wait();
  if (preview === 'error') {
    throw new Error('Audit logs preview error');
  }
  if (preview === 'empty') {
    return { items: [], totalCount: 0 };
  }
  return {
    items: MOCK_AUDIT_LOGS.map((item) => ({
      ...item,
      changes: item.changes.map((c) => ({ ...c })),
    })),
    totalCount: MOCK_AUDIT_LOGS.length,
  };
}
