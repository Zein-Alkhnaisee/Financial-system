import { describe, expect, it } from 'vitest';
import type { CompanyStatusEvent } from '../types/companies.types.ts';
import { companyActivity } from './activity.ts';

const event = (action: CompanyStatusEvent['action'], at: string): CompanyStatusEvent => ({ action, at, statusAfter: action === 'suspended' ? 'suspended' : 'active', actor: '', reason: '' });

describe('استمرارية الشركة', () => {
  it('شركة أُنشئت أمس: يومان في العدد وفي الأعمدة، وما قبل الإنشاء بلا حالة', () => {
    const a = companyActivity({ createdAt: '2026-12-22T10:00', status: 'active', history: [event('created', '2026-12-22T10:00')] }, '2026-12-23');
    expect([a.totalDays, a.stoppedDays]).toEqual([2, 0]);
    expect(a.recent).toHaveLength(30);
    expect(a.recent.filter((d) => d.status)).toEqual([{ date: '2026-12-22', status: 'active' }, { date: '2026-12-23', status: 'active' }]);
  });

  it('تطرح مدة الإيقاف، ويومه وحده موقوف', () => {
    const a = companyActivity({ createdAt: '2026-11-21T10:00', status: 'active', history: [event('reactivated', '2026-12-18T11:10'), event('suspended', '2026-12-17T08:40'), event('created', '2026-11-21T10:00')] }, '2026-12-23');
    expect([a.totalDays, a.stoppedDays]).toEqual([33, 1]);
    expect(a.recent.filter((d) => d.status === 'suspended').map((d) => d.date)).toEqual(['2026-12-17']);
  });

  it('شركة أُوقفت مساء اليوم تظهر موقوفة اليوم', () => {
    const a = companyActivity({ createdAt: '2026-04-20T10:00', status: 'suspended', history: [event('suspended', '2026-12-23T21:00')] }, '2026-12-23');
    expect(a.recent[29].status).toBe('suspended');
    expect(a.recent[28].status).toBe('active');
    expect(a.stoppedDays).toBe(1);
  });

  it('شركة عمرها 100 يوم توقفت 10 أيام قديمة: تبقى في المجموع وتغيب عن آخر 30 يومًا', () => {
    const a = companyActivity({ createdAt: '2026-09-15T10:00', status: 'active', history: [event('reactivated', '2026-10-11T00:00'), event('suspended', '2026-10-01T00:00')] }, '2026-12-23');
    expect([a.totalDays, a.stoppedDays]).toEqual([100, 10]);
    expect(a.recent.every((d) => d.status === 'active')).toBe(true);
  });
});
