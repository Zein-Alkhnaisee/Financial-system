import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { env } from '@/configs/env';
import type { Permission } from '@/configs/permissions';
import { ASSIGNABLE_PERMISSIONS, PERMISSION_DEPENDENCIES, PERMISSION_GROUPS, PERMISSION_LABELS } from '../mocks/admins.mock.ts';
import { fetchPermissionCatalog } from '../services/adminsHttp.ts';

type PermissionTexts = Record<string, { label?: string } | undefined>;

export interface PermissionGroup {
  key: string;
  label: string;
  keys: Permission[];
}

/**
 * الصلاحيات القابلة للمنح بأسمائها ومجموعاتها وتبعياتها من الخادم (GET /admin/permissions).
 * القائمة المحلية للمحاكاة، وأثناء التحميل، ولمن لا يحق له قراءة الكتالوج.
 */
export function usePermissionCatalog() {
  const { t, i18n } = useTranslation();
  const { data } = useQuery({
    queryKey: ['admin', 'permission-catalog', i18n.language],
    queryFn: fetchPermissionCatalog,
    enabled: !env.useMocks,
    staleTime: Infinity,
  });

  return useMemo(() => {
    if (data?.length) {
      const names = new Map(data.map((p) => [p.key, p.name]));
      return {
        keys: data.map((p) => p.key as Permission),
        groups: [...new Set(data.map((p) => p.group))].map((group): PermissionGroup => ({
          key: group,
          label: group,
          keys: data.filter((p) => p.group === group).map((p) => p.key as Permission),
        })),
        /** ما تتطلبه الصلاحيات المختارة مباشرة */
        requiredBy: (selected: readonly Permission[]) =>
          new Set(data.filter((p) => selected.includes(p.key as Permission)).flatMap((p) => p.requires as Permission[])),
        labelOf: (key: string) => names.get(key) ?? key,
      };
    }
    // المفاتيح فيها نقطة فلا تصلح كمسار i18next: نقرأ كائن الترجمات كاملًا
    const texts = t('admins.permissions', { returnObjects: true }) as PermissionTexts;
    const dependencies = Object.entries(PERMISSION_DEPENDENCIES) as Array<[Permission, readonly Permission[]]>;
    return {
      keys: ASSIGNABLE_PERMISSIONS.map((p) => p.key),
      groups: PERMISSION_GROUPS.map((group): PermissionGroup => ({
        key: group,
        label: t(`admins.permissionGroups.${group}`),
        keys: ASSIGNABLE_PERMISSIONS.filter((p) => p.group === group).map((p) => p.key),
      })),
      requiredBy: (selected: readonly Permission[]) =>
        new Set(dependencies.filter(([, dependents]) => dependents.some((d) => selected.includes(d))).map(([required]) => required)),
      labelOf: (key: string) => texts?.[key]?.label ?? PERMISSION_LABELS[key] ?? key,
    };
  }, [data, t]);
}
