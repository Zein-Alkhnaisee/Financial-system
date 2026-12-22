import { env } from '@/configs/env';
import { MOCK_AUDIT_LOGS } from '../mocks/auditLogs.mock.ts';
import type { AuditLogEntry, AuditLogsResponse } from '../types/auditLogs.types.ts';
import { fetchAuditActions, fetchAuditLog, fetchAuditLogs, type AuditActionOption, type AuditFilters } from './auditLogsHttp.ts';

const wait = (ms = 160) => new Promise((r) => setTimeout(r, ms));

const cloneEntry = (item: AuditLogEntry): AuditLogEntry => ({ ...item, changes: item.changes.map((c) => ({ ...c })) });

/** GET /admin/audit-logs. الفلاتر (الفعل والفترة) تُطبَّق في الخادم في الوضع الفعلي، وعلى العميل في المحاكاة */
export async function getAuditLogs(preview?: string | null, filters: AuditFilters = {}): Promise<AuditLogsResponse> {
  if (!env.useMocks) return fetchAuditLogs(filters);
  await wait();
  if (preview === 'error') {
    throw new Error('Audit logs preview error');
  }
  if (preview === 'empty') {
    return { items: [], totalCount: 0 };
  }
  return { items: MOCK_AUDIT_LOGS.map(cloneEntry), totalCount: MOCK_AUDIT_LOGS.length };
}

/** GET /admin/audit-logs/{id}. يرجع null إن لم يوجد */
export async function getAuditLogEntry(id: string): Promise<AuditLogEntry | null> {
  if (!env.useMocks) return fetchAuditLog(id);
  await wait();
  const found = MOCK_AUDIT_LOGS.find((e) => e.id === id);
  return found ? cloneEntry(found) : null;
}

/** GET /admin/audit-logs/actions: خيارات فلتر الفعل. في المحاكاة تُبنى من الترجمة المحلية (يرجع null) */
export async function getAuditActions(): Promise<AuditActionOption[] | null> {
  if (env.useMocks) return null;
  return fetchAuditActions();
}
