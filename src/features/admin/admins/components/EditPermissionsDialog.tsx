import { useState } from "react";
import { ShieldCheck, UserCog, UserRound } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Alert, Button, StatusBadge } from "@/ui";
import type { Permission } from "@/configs/permissions";
import { ASSIGNABLE_PERMISSIONS } from "../mocks/admins.mock.ts";
import { editPermissionsSchema } from "../schemas/adminsSchemas.ts";
import type { AdminMember } from "../types/admins.types.ts";
import { DialogShell } from "./DialogShell.tsx";
import { PermissionPicker } from "./PermissionPicker.tsx";
import { SectionTitle } from "./SectionTitle.tsx";
import { usePermissionLabel } from "./usePermissionLabel.ts";

interface EditPermissionsDialogProps {
  admin: AdminMember | null;
  loading: boolean;
  serverError: string | null;
  onCancel: () => void;
  onSubmit: (adminId: string, permissions: Permission[]) => void;
}

export function EditPermissionsDialog({
  admin,
  loading,
  serverError,
  onCancel,
  onSubmit,
}: EditPermissionsDialogProps) {
  const { t } = useTranslation();
  const labelOf = usePermissionLabel();
  const [permissions, setPermissions] = useState<Permission[]>(() =>
    admin ? [...admin.permissions] : [],
  );
  const [error, setError] = useState<string | undefined>();

  if (!admin) return null;

  const added = permissions.filter((p) => !admin.permissions.includes(p));
  const removed = admin.permissions.filter((p) => !permissions.includes(p));
  const changed = added.length > 0 || removed.length > 0;

  function handleSubmit() {
    if (!admin) return;
    const parsed = editPermissionsSchema.safeParse({ permissions });
    if (!parsed.success) {
      setError(parsed.error.flatten().fieldErrors.permissions?.[0]);
      return;
    }
    if (!changed) {
      setError(t("admins.editDialog.unchanged"));
      return;
    }
    setError(undefined);
    onSubmit(admin.id, parsed.data.permissions);
  }

  return (
    <DialogShell
      open
      size="lg"
      busy={loading}
      icon={<UserCog size={22} strokeWidth={2} />}
      title={t("admins.editDialog.title", { name: admin.name })}
      description={t("admins.editDialog.description")}
      onClose={onCancel}
      onSubmit={handleSubmit}
      footer={
        <>
          <Button type="submit" variant="primary" loading={loading}>
            {t("admins.editDialog.submit")}
          </Button>
          <Button variant="secondary" disabled={loading} onClick={onCancel}>
            {t("common.cancel")}
          </Button>
        </>
      }
    >
      {serverError && (
        <div className="mb-4">
          <Alert tone="danger">{serverError}</Alert>
        </div>
      )}
      {/* الجوال: الحساب ← الصلاحيات ← التغييرات والتنبيه. الشاشات الكبيرة: الحساب والتنبيه يمينًا والصلاحيات يسارًا */}
      <div className="grid gap-5 [grid-template-areas:'account'_'perms'_'aside'] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:grid-rows-[auto_1fr] lg:gap-x-0 lg:gap-y-4 lg:[grid-template-areas:'account_perms'_'aside_perms']">
        <section className="flex min-w-0 flex-col [grid-area:account] lg:pe-6">
          <div className="max-lg:hidden">
            <SectionTitle
              icon={<UserRound size={15} strokeWidth={2} />}
              title={t("admins.editDialog.accountSection")}
              hint={t("admins.editDialog.accountSectionHint")}
            />
          </div>
          <div className="flex items-center gap-3 rounded-lg border border-border bg-surface-2/60 p-3.5">
            <span
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-surface to-surface-2 text-base font-semibold text-primary-text shadow-sm ring-1 ring-border"
              aria-hidden="true"
            >
              {admin.name.trim().charAt(0)}
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="truncate text-sm font-semibold text-heading">
                {admin.name}
              </span>
              <bdi
                dir="ltr"
                className="w-fit max-w-full truncate text-xs text-text-muted"
              >
                {admin.email}
              </bdi>
              <span className="text-xs text-text-muted">
                {t("admins.editDialog.lastLogin")}:{" "}
                {admin.lastLoginAt ? (
                  <bdi dir="ltr" className="tabular-nums">
                    {admin.lastLoginAt}
                  </bdi>
                ) : (
                  t("admins.editDialog.never")
                )}
              </span>
            </div>
            <StatusBadge
              status={admin.status}
              label={t(`status.${admin.status}`)}
            />
          </div>
        </section>

        <div className="flex min-w-0 flex-col gap-4 [grid-area:aside] lg:pe-6">
          <div
            className={`flex flex-col gap-2 rounded-lg border border-dashed border-border p-3.5 ${changed ? "" : "max-lg:hidden"}`}
          >
            <span className="text-xs font-semibold text-heading">
              {t("admins.editDialog.changes")}
            </span>
            {changed ? (
              <div className="flex flex-col gap-2">
                {added.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs text-text-muted">
                      {t("admins.editDialog.added")}:
                    </span>
                    {added.map((p) => (
                      <span
                        key={p}
                        className="rounded-full bg-success-soft px-2 py-0.5 text-xs font-medium text-success"
                      >
                        + {labelOf(p)}
                      </span>
                    ))}
                  </div>
                )}
                {removed.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs text-text-muted">
                      {t("admins.editDialog.removed")}:
                    </span>
                    {removed.map((p) => (
                      <span
                        key={p}
                        className="rounded-full bg-danger-soft px-2 py-0.5 text-xs font-medium text-danger line-through decoration-danger/50"
                      >
                        {labelOf(p)}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <span className="text-xs text-text-muted">
                {t("admins.editDialog.noChanges")}
              </span>
            )}
          </div>

          <Alert tone="info" title={t("admins.editDialog.noticeTitle")}>
            {t("admins.editDialog.noticeBody")}
          </Alert>
        </div>

        <section className="flex min-w-0 flex-col border-border [grid-area:perms] lg:border-s lg:ps-6">
          <SectionTitle
            icon={<ShieldCheck size={15} strokeWidth={2} />}
            title={t("admins.inviteDialog.permissionsSection")}
            hint={t("admins.editDialog.permissionsHint")}
            aside={
              <span className="shrink-0 rounded-full bg-primary-soft px-2 py-0.5 text-[11px]/4 font-semibold text-primary-text tabular-nums">
                {t("admins.inviteDialog.selectedCount", {
                  count: permissions.length,
                  total: ASSIGNABLE_PERMISSIONS.length,
                })}
              </span>
            }
          />
          <PermissionPicker
            idPrefix="edit-perm"
            layout="cards"
            showHeader={false}
            value={permissions}
            disabled={loading}
            error={error}
            onChange={(next) => {
              setPermissions(next);
              if (error) setError(undefined);
            }}
          />
        </section>
      </div>
    </DialogShell>
  );
}
