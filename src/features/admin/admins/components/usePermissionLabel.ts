import { useTranslation } from 'react-i18next';
import { PERMISSION_LABELS } from '../mocks/admins.mock.ts';

type PermissionTexts = Record<string, { label?: string; description?: string } | undefined>;

/**
 * مفاتيح الصلاحيات تحتوي نقطة (shareholders.view) فلا تصلح كمسار i18next مباشرة،
 * لذا نقرأ كائن الترجمات كاملًا ونبحث فيه بالمفتاح.
 */
export function usePermissionLabel() {
  const { t } = useTranslation();
  const texts = t('admins.permissions', { returnObjects: true }) as PermissionTexts;
  return (perm: string): string => texts?.[perm]?.label ?? PERMISSION_LABELS[perm] ?? perm;
}
