import { describe, expect, it } from 'vitest';
import { toAuditEntry } from './auditLogsHttp.ts';

describe('toAuditEntry', () => {
  it('يبني فروق الحقول من before/after ويستعمل تسمية الخادم', () => {
    const entry = toAuditEntry({
      id: 42,
      actor: { type: 'admin', id: 3, name: 'سامر خليل' },
      action: 'admin.permissions_updated',
      action_label: 'تعديل صلاحيات',
      entity: { type: 'admin', id: 7, label: 'رنا' },
      before: { permissions: 'a', same: 1 },
      after: { permissions: 'a,b', same: 1 },
      ip: '1.2.3.4',
      created_at: '2026-11-10T08:30:00Z',
    });
    expect(entry.reference).toBe('AUD-2026-000042');
    expect(entry.actionLabel).toBe('تعديل صلاحيات');
    expect(entry.targetKind).toBe('admin');
    expect(entry.changes.map((c) => c.key)).toEqual(['permissions']);
    expect(entry.summary).toMatchObject({ kind: 'diff_text', before: 'a', after: 'a,b' });
  });

  it('سجل بلا تغييرات يعرض تسمية الفعل', () => {
    const entry = toAuditEntry({
      id: 1, actor: { type: 'system', id: null, name: null }, action: 'x', action_label: 'حدث',
      entity: { type: 'tenant', id: null, label: null }, before: null, after: null, ip: null, created_at: '2026-11-10T08:30:00Z',
    });
    expect(entry.actorName).toBe('النظام');
    expect(entry.targetKind).toBe('system');
    expect(entry.summary).toMatchObject({ kind: 'added_text', after: 'حدث' });
  });
});
