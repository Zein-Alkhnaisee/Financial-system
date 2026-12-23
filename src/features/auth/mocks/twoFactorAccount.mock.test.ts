import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mockAdminSession } from '@/mocks/adminSessions.mock';
import {
  TWO_FACTOR_ACCOUNTS_STORAGE_KEY,
  getTwoFactorAccount,
  markTwoFactorDisabled,
  markTwoFactorEnabled,
  resetTwoFactorAccountsMock,
  updateTwoFactorAccount,
} from './twoFactorAccount.mock.ts';

vi.mock('@/configs/env', () => ({ env: { apiUrl: '', useMocks: true } }));

const TEST_ACCOUNTS = ['limited@reemlink.test', 'super-a@reemlink.test', 'suspended@reemlink.test'];
const BOUND = 'bound-admin@reemlink.test';
const stored = () => JSON.parse(localStorage.getItem(TWO_FACTOR_ACCOUNTS_STORAGE_KEY) ?? '{}');

describe('حالة التحقق الثنائي لكل حساب (محاكاة)', () => {
  beforeEach(() => resetTwoFactorAccountsMock());

  it.each(TEST_ACCOUNTS)('%s: بلا سجل محفوظ = معطّل، والتوصية لم تُغلق بعد', (email) => {
    expect(getTwoFactorAccount(email)).toMatchObject({ enabled: false, setupCompleted: false, recommendationDismissed: false, boundAt: null });
  });

  it('لا تُستنتج الحالة من اسم الحساب: بادئات setup و new و limited و suspended كلها معطّلة', () => {
    ['setup-x@a.test', 'new-x@a.test', 'limited@x.test', 'suspended@x.test', 'anything@x.test'].forEach((e) => expect(getTwoFactorAccount(e).enabled).toBe(false));
  });

  it('التفعيل المسبق صريح فقط عبر إعداد الحسابات الابتدائية', () => {
    expect(getTwoFactorAccount(BOUND)).toMatchObject({ enabled: true, setupCompleted: true, recommendationDismissed: true });
  });

  it('الدور والصلاحيات لا تتأثر بحالة التحقق الثنائي', () => {
    const before = TEST_ACCOUNTS.map((e) => mockAdminSession(e));
    TEST_ACCOUNTS.forEach((e) => markTwoFactorEnabled(e));
    expect(TEST_ACCOUNTS.map((e) => mockAdminSession(e))).toEqual(before);
    expect(before[0].user.roleLabel).toBe('أدمن');
    expect(before[0].permissions).toHaveLength(3);
    expect(before[1].user.roleLabel).toBe('مدير المنصة');
  });

  it('حالة مفعّلة محفوظة تُحترم', () => {
    markTwoFactorEnabled('limited@reemlink.test');
    expect(getTwoFactorAccount('limited@reemlink.test').enabled).toBe(true);
    expect(getTwoFactorAccount('super-a@reemlink.test').enabled).toBe(false);
  });

  it('حالة معطّلة محفوظة تُحترم، حتى لحساب مفعّل ابتدائيًا', () => {
    markTwoFactorDisabled(BOUND);
    expect(getTwoFactorAccount(BOUND)).toMatchObject({ enabled: false, boundAt: null });
  });

  it('إغلاق التوصية غير حاجب ويُحفظ لهذا الحساب فقط دون تفعيل التحقق', () => {
    updateTwoFactorAccount('super-a@reemlink.test', { recommendationDismissed: true });
    expect(getTwoFactorAccount('super-a@reemlink.test')).toMatchObject({ enabled: false, recommendationDismissed: true });
    expect(getTwoFactorAccount('limited@reemlink.test').recommendationDismissed).toBe(false);
    expect(stored()['super-a@reemlink.test'].enabled).toBe(false);
  });

  it('التفعيل من الإعدادات يجعل الدخول اللاحق يتطلب التحدّي، والتعطيل يعيده مباشرًا', () => {
    markTwoFactorEnabled('suspended@reemlink.test');
    expect(getTwoFactorAccount('Suspended@Reemlink.test ').enabled).toBe(true);
    markTwoFactorDisabled('suspended@reemlink.test');
    expect(getTwoFactorAccount('suspended@reemlink.test').enabled).toBe(false);
  });

  describe('سجلات localStorage القديمة (من قاعدة البادئة السابقة)', () => {
    const legacy = { enabled: true, setupCompleted: true, recommendationDismissed: true, boundAt: '2026-06-14', backupCodesRemaining: 7, backupCodesTotal: 10 };

    it('سجل ابتدائي قديم مفعّل لحساب غير مفعّل صراحةً يُعامل كمعطّل مع بقاء إغلاق التوصية', () => {
      localStorage.setItem(TWO_FACTOR_ACCOUNTS_STORAGE_KEY, JSON.stringify({ 'super-a@reemlink.test': legacy }));
      expect(getTwoFactorAccount('super-a@reemlink.test')).toMatchObject({ enabled: false, boundAt: null, recommendationDismissed: true });
    });

    it('تفعيل حقيقي محفوظ (بتاريخ يومه) لا يُمس', () => {
      markTwoFactorEnabled('super-a@reemlink.test');
      const before = stored();
      expect(getTwoFactorAccount('super-a@reemlink.test').enabled).toBe(true);
      expect(stored()).toEqual(before);
    });

    it('الترحيل لا يمسح بقية السجلات ولا يعدّل التخزين عند القراءة', () => {
      const all = { 'super-a@reemlink.test': legacy, 'limited@reemlink.test': { ...legacy, enabled: false, boundAt: null } };
      localStorage.setItem(TWO_FACTOR_ACCOUNTS_STORAGE_KEY, JSON.stringify(all));
      getTwoFactorAccount('super-a@reemlink.test');
      expect(stored()).toEqual(all);
    });
  });
});
