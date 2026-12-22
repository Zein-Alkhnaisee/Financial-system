import { useTranslation } from 'react-i18next';
import { Checkbox } from '@/ui';
import { cx } from '@/ui/lib/cx';
import type { Permission } from '@/configs/permissions';
import { ASSIGNABLE_PERMISSIONS, PERMISSION_DEPENDENCIES, PERMISSION_GROUPS } from '../mocks/admins.mock.ts';
import { usePermissionLabel } from './usePermissionLabel.ts';

const DEPENDENCIES = Object.entries(PERMISSION_DEPENDENCIES) as Array<[Permission, readonly Permission[]]>;

/** الصلاحيات المطلوبة حاليًا بسبب صلاحيات أخرى مختارة (تظهر مختارة ومقفلة) */
function requiredBy(selected: readonly Permission[]): Set<Permission> {
  return new Set(DEPENDENCIES.filter(([, deps]) => deps.some((d) => selected.includes(d))).map(([req]) => req));
}

/** يضيف الصلاحيات المطلوبة تلقائيًا لأي اختيار */
function withRequiredPermissions(selected: readonly Permission[]): Permission[] {
  const out = [...selected];
  // التبعيات متسلسلة (معالجة الطلبات ← عرض الطلبات ← عرض المساهمين): نكرر حتى لا يضاف جديد
  for (let changed = true; changed; ) {
    changed = false;
    requiredBy(out).forEach((req) => {
      if (!out.includes(req)) {
        out.push(req);
        changed = true;
      }
    });
  }
  return out;
}

interface PermissionPickerProps {
  idPrefix: string;
  value: Permission[];
  onChange: (next: Permission[]) => void;
  disabled?: boolean;
  error?: string;
  /** columns: المجموعات جنبًا إلى جنب داخل لوحة واحدة. cards: كل مجموعة بطاقة مستقلة وخياراتها في عمودين */
  layout?: 'columns' | 'cards' | 'matrix';
  /** إظهار عنوان «الصلاحيات» والعدّاد فوق القائمة (يبقى متاحًا لقارئ الشاشة دائمًا) */
  showHeader?: boolean;
}

/** اختيار الصلاحيات مجمّعة حسب القسم، لكل مجموعة زر «تحديد الكل»، مع عدّاد المختار */
export function PermissionPicker({
  idPrefix,
  value,
  onChange,
  disabled = false,
  error,
  layout = 'columns',
  showHeader = true,
}: PermissionPickerProps) {
  const { t } = useTranslation();
  const labelOf = usePermissionLabel();
  const cards = layout === 'cards';
  const matrix = layout === 'matrix';
  const legendId = `${idPrefix}-legend`;
  const errorId = `${idPrefix}-error`;

  const locked = requiredBy(value);

  function toggle(perm: Permission) {
    if (locked.has(perm)) return;
    onChange(withRequiredPermissions(value.includes(perm) ? value.filter((p) => p !== perm) : [...value, perm]));
  }

  function toggleGroup(keys: Permission[], allSelected: boolean) {
    onChange(
      withRequiredPermissions(
        allSelected ? value.filter((p) => !keys.includes(p)) : [...value, ...keys.filter((k) => !value.includes(k))],
      ),
    );
  }

  if (matrix) {
    return (
      <div role="group" aria-labelledby={legendId} aria-describedby={error ? errorId : undefined} className="flex min-w-0 flex-col gap-2">
        <div className={cx('flex items-baseline justify-between gap-3', !showHeader && 'sr-only')}>
          <span id={legendId} className="text-sm font-medium text-text">
            {t('admins.inviteDialog.permissionsLegend')}
          </span>
          <span className="text-xs text-text-muted tabular-nums">
            {t('admins.inviteDialog.selectedCount', { count: value.length, total: ASSIGNABLE_PERMISSIONS.length })}
          </span>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {ASSIGNABLE_PERMISSIONS.map((perm) => {
            const isOn = value.includes(perm.key) || locked.has(perm.key);
            return (
              <div
                key={perm.key}
                className={cx(
                  'rounded-md border px-3.5 py-2.5 transition-colors duration-150',
                  error ? 'border-danger' : isOn ? 'border-primary/40 bg-primary-soft/50' : 'border-border bg-surface hover:bg-surface-2/60',
                )}
              >
                <Checkbox
                  id={`${idPrefix}-${perm.key}`}
                  label={labelOf(perm.key)}
                  description={locked.has(perm.key) ? t('admins.inviteDialog.requiredHint') : undefined}
                  checked={isOn}
                  disabled={disabled || locked.has(perm.key)}
                  onChange={() => toggle(perm.key)}
                />
              </div>
            );
          })}
        </div>
        {error && (
          <span id={errorId} className="text-xs text-danger">
            {error}
          </span>
        )}
      </div>
    );
  }

  return (
    <div role="group" aria-labelledby={legendId} aria-describedby={error ? errorId : undefined} className="flex min-w-0 flex-col gap-2">
      <div className={cx('flex items-baseline justify-between gap-3', !showHeader && 'sr-only')}>
        <span id={legendId} className="text-sm font-medium text-text">
          {t('admins.inviteDialog.permissionsLegend')}
        </span>
        <span className="text-xs text-text-muted tabular-nums">
          {t('admins.inviteDialog.selectedCount', { count: value.length, total: ASSIGNABLE_PERMISSIONS.length })}
        </span>
      </div>

      <div
        className={
          cards
            ? 'flex flex-col gap-3'
            : cx('grid gap-x-6 gap-y-4 rounded-md border bg-surface-2 p-4 sm:grid-cols-2', error ? 'border-danger' : 'border-transparent')
        }
      >
        {PERMISSION_GROUPS.map((group) => {
          const perms = ASSIGNABLE_PERMISSIONS.filter((p) => p.group === group);
          const keys = perms.map((p) => p.key);
          const picked = keys.filter((k) => value.includes(k)).length;
          const allSelected = picked === keys.length;
          return (
            <div
              key={group}
              className={cx(
                'flex min-w-0 flex-col gap-1.5',
                cards && 'rounded-lg border bg-surface-2/60 p-3 transition-colors duration-200',
                cards && (error ? 'border-danger' : picked > 0 ? 'border-primary/30' : 'border-border'),
              )}
            >
              <div className={cx('flex items-center justify-between gap-2', cards && 'border-b border-border pb-2')}>
                <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-heading">
                  {t(`admins.permissionGroups.${group}`)}
                  {cards && (
                    <span className="rounded-full bg-surface px-1.5 text-[11px]/4.5 font-medium text-text-muted tabular-nums">
                      {picked}/{keys.length}
                    </span>
                  )}
                </span>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => toggleGroup(keys, allSelected)}
                  className="cursor-pointer rounded-sm border-0 bg-transparent px-1 py-0.5 text-xs font-medium text-primary-text hover:underline disabled:cursor-not-allowed disabled:opacity-55"
                >
                  {allSelected ? t('admins.inviteDialog.clearAll') : t('admins.inviteDialog.selectAll')}
                </button>
              </div>
              <div className={cards ? 'grid gap-x-3 sm:grid-cols-2' : 'flex flex-col'}>
                {perms.map((perm) => (
                  <Checkbox
                    key={perm.key}
                    id={`${idPrefix}-${perm.key}`}
                    label={labelOf(perm.key)}
                    description={locked.has(perm.key) ? t('admins.inviteDialog.requiredHint') : undefined}
                    checked={value.includes(perm.key) || locked.has(perm.key)}
                    disabled={disabled || locked.has(perm.key)}
                    onChange={() => toggle(perm.key)}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {error && (
        <span id={errorId} className="text-xs text-danger">
          {error}
        </span>
      )}
    </div>
  );
}
