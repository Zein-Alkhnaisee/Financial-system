import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button, Tabs } from '@/ui';
import { env } from '@/configs/env';
import { PATHS } from '@/configs/paths';
import { PERM } from '@/configs/permissions';
import { ProfilePage, TwoFactorPage } from '@/features/admin/profile';
import { useCan } from '@/hooks/useCan';
import { useHeaderActions } from '@/layouts/DashboardLayout';
import { AppearanceSettingsTab } from '../components/AppearanceSettingsTab.tsx';
import { CompanySettingsTab } from '../components/CompanySettingsTab.tsx';
import type { SettingsScenario, SettingsTabKey } from '../types/settings.types.ts';

/**
 * شاشة الإعدادات الموحّدة:
 * - إعدادات الشركة (لأصحاب صلاحية الأمان/السوبر أدمن): طلبات السحب، العملات، ورابط الأدمن والدعوات.
 * - التحقق الثنائي (مُرحَّل من الشريط الجانبي): لكل أدمن.
 * - الحساب وكلمة المرور: الملف الشخصي وتغيير كلمة المرور.
 * - المظهر واللغة: فاتح / داكن / حسب النظام + العربية / الإنجليزية.
 */
export function SettingsPage() {
  const { t } = useTranslation();
  const can = useCan();
  const [params, setParams] = useSearchParams();

  const navigate = useNavigate();
  const canViewRates = can(PERM.exchangeRatesView);
  // خارج تبويب الشركة لأن صلاحيتها تُمنح لأدمن عادي لا يرى ذلك التبويب
  useHeaderActions(
    useMemo(
      () =>
        canViewRates ? (
          <Button variant="secondary" onClick={() => navigate(PATHS.admin.exchangeRates)}>{t('settings.rates.open')}</Button>
        ) : null,
      [canViewRates, navigate, t],
    ),
  );

  const canManageCompany = can(PERM.securityView);
  const preview = env.useMocks ? params.get('preview') : null;
  const scenario: SettingsScenario | undefined = preview === 'error' ? 'error' : undefined;

  const tabs: Array<{ key: SettingsTabKey; label: string }> = [
    ...(canManageCompany ? [{ key: 'company' as const, label: t('settings.tabs.company') }] : []),
    { key: 'two-factor', label: t('settings.tabs.twoFactor') },
    { key: 'account', label: t('settings.tabs.account') },
    { key: 'appearance', label: t('settings.tabs.appearance') },
  ];

  const requestedTab = params.get('tab') as SettingsTabKey | null;
  const defaultTab: SettingsTabKey = canManageCompany ? 'company' : 'two-factor';
  const activeTab: SettingsTabKey = tabs.some((item) => item.key === requestedTab)
    ? (requestedTab as SettingsTabKey)
    : defaultTab;

  function handleTabChange(next: string) {
    setParams(
      (prev) => {
        const updated = new URLSearchParams(prev);
        updated.set('tab', next);
        updated.delete('action');
        return updated;
      },
      { replace: true },
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-5">
      <Tabs
        id="admin-settings-tabs"
        label={t('settings.tabsLabel')}
        tabs={tabs}
        activeKey={activeTab}
        onChange={handleTabChange}
      />

      {activeTab === 'company' && canManageCompany && (
        <CompanySettingsTab previewLoading={preview === 'loading'} scenario={scenario} />
      )}
      {activeTab === 'two-factor' && <TwoFactorPage />}
      {activeTab === 'account' && <ProfilePage />}
      {activeTab === 'appearance' && <AppearanceSettingsTab />}
    </div>
  );
}
