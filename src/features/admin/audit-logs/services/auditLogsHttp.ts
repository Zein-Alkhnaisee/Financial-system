import { ApiError, apiRequest, toDateOnly, toStamp } from '@/api';
import type { AuditDiffField, AuditLogEntry, AuditLogsResponse, AuditTargetKind } from '../types/auditLogs.types.ts';

/** الاتصال الفعلي بسجل التدقيق (يُستدعى من auditLogsApi عندما VITE_USE_MOCKS=false) */

interface ApiAuditItem {
  id: number;
  actor: { type: string; id: number | null; name: string | null };
  action: string;
  action_label: string;
  entity: { type: string; id: number | null; label: string | null };
  before: unknown;
  after: unknown;
  ip: string | null;
  user_agent?: string | null;
  created_at: string;
}

export interface AuditFilters {
  actorId?: string;
  entityType?: string;
  action?: string;
  from?: string;
  to?: string;
}

const MAX_PAGES = 5;
const PER_PAGE = 100;

const TARGET_KINDS: Record<string, AuditTargetKind> = {
  shareholder: 'shareholder',
  admin: 'admin',
  invitation: 'invitation',
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function show(v: unknown): string | null {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'string') return v;
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  return JSON.stringify(v);
}

/** الحقول التي تغيّرت بين before و after (كلاهما كائن JSON اختياري) */
function diffFields(before: unknown, after: unknown): AuditDiffField[] {
  const b = isRecord(before) ? before : {};
  const a = isRecord(after) ? after : {};
  const keys = [...new Set([...Object.keys(b), ...Object.keys(a)])];
  return keys
    .filter((k) => JSON.stringify(b[k]) !== JSON.stringify(a[k]))
    .map((k) => ({ key: k, labelKey: `auditLogs.fields.${k}`, before: show(b[k]), after: show(a[k]), isLtr: true }));
}

function reference(id: number, iso: string): string {
  return `AUD-${new Date(iso).getUTCFullYear()}-${String(id).padStart(6, '0')}`;
}

export function toAuditEntry(i: ApiAuditItem): AuditLogEntry {
  const changes = diffFields(i.before, i.after);
  const first = changes[0];
  const kind = TARGET_KINDS[i.entity.type] ?? 'system';
  return {
    id: String(i.id),
    reference: reference(i.id, i.created_at),
    occurredAt: toStamp(i.created_at),
    dateOnly: toDateOnly(i.created_at),
    actorName: i.actor.name ?? (i.actor.type === 'system' ? 'النظام' : '—'),
    actorId: i.actor.id !== null ? String(i.actor.id) : undefined,
    action: i.action,
    actionLabel: i.action_label,
    targetKind: kind,
    entityType: i.entity.type,
    targetId: i.entity.id !== null ? String(i.entity.id) : undefined,
    targetLabel: i.entity.label ?? i.entity.type,
    targetIsLtr: kind === 'invitation' || /@/.test(i.entity.label ?? ''),
    ipAddress: i.ip ?? '—',
    device: i.user_agent ?? '—',
    summary: first
      ? first.before
        ? { kind: 'diff_text', before: first.before, after: first.after, isLtr: true }
        : { kind: 'added_text', after: first.after, isLtr: true }
      : { kind: 'added_text', after: i.action_label },
    changes,
  };
}

export async function fetchAuditLogs(filters: AuditFilters = {}): Promise<AuditLogsResponse> {
  const items: AuditLogEntry[] = [];
  let total = 0;
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const res = await apiRequest<ApiAuditItem[]>('/admin/audit-logs', {
      query: { page, per_page: PER_PAGE, actor_id: filters.actorId, entity_type: filters.entityType, action: filters.action, from: filters.from, to: filters.to },
    });
    items.push(...res.data.map(toAuditEntry));
    total = res.meta?.total ?? items.length;
    if (!res.meta || page >= res.meta.last_page) break;
  }
  return { items, totalCount: total };
}

/** يرجع null إن لم يوجد (404) */
export async function fetchAuditLog(id: string): Promise<AuditLogEntry | null> {
  try {
    const { data } = await apiRequest<ApiAuditItem>(`/admin/audit-logs/${id}`);
    return toAuditEntry(data);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export interface AuditActionOption {
  action: string;
  label: string;
}

export async function fetchAuditActions(): Promise<AuditActionOption[]> {
  const { data } = await apiRequest<Array<{ action: string; action_label: string }>>('/admin/audit-logs/actions');
  return data.map((a) => ({ action: a.action, label: a.action_label }));
}
