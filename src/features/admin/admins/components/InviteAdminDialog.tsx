import { useState, type ChangeEvent, type ReactNode } from 'react';
import { ShieldCheck, UserPlus, UserRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Alert, Button, PhoneInput, TextField } from '@/ui';
import type { Permission } from '@/configs/permissions';
import { ASSIGNABLE_PERMISSIONS } from '../mocks/admins.mock.ts';
import { inviteAdminSchema } from '../schemas/adminsSchemas.ts';
import { AdminsApiError } from '../services/adminsApi.ts';
import type { AdminInvitation, AdminMember, InviteAdminInput } from '../types/admins.types.ts';
import { DialogShell } from './DialogShell.tsx';
import { PermissionPicker } from './PermissionPicker.tsx';

interface InviteAdminDialogProps {
  open: boolean;
  loading: boolean;
  serverError: Error | null;
  /** للتحقق الفوري من تكرار البريد قبل الإرسال */
  admins: readonly AdminMember[];
  invitations: readonly AdminInvitation[];
  onClearServerError: () => void;
  onCancel: () => void;
  onSubmit: (values: InviteAdminInput) => void;
}

type FieldErrors = { name?: string; email?: string; phone?: string; permissions?: string };

/** ‎+963 944 552 100 */
function formatPhone(code: string, digits: string): string {
  return `${code} ${digits.replace(/(\d{3})(?=\d)/g, '$1 ')}`;
}

function SectionTitle({ icon, title, hint, aside }: { icon: ReactNode; title: string; hint: string; aside?: ReactNode }) {
  return (
    <div className="mb-4 flex items-start gap-2.5">
      <span
        className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary-text"
        aria-hidden="true"
      >
        {icon}
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="m-0 text-sm/6 font-semibold text-heading">{title}</h3>
          {aside}
        </div>
        <p className="m-0 text-xs/5 text-text-muted">{hint}</p>
      </div>
    </div>
  );
}

export function InviteAdminDialog({
  open,
  loading,
  serverError,
  admins,
  invitations,
  onClearServerError,
  onCancel,
  onSubmit,
}: InviteAdminDialogProps) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [countryCode, setCountryCode] = useState('+963');
  const [phone, setPhone] = useState('');
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const emailServerError =
    serverError instanceof AdminsApiError && serverError.field === 'email' ? serverError.message : undefined;
  const generalServerError = serverError && !emailServerError ? serverError.message : null;

  function clear(field: keyof FieldErrors) {
    if (fieldErrors[field]) setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    if (serverError) onClearServerError();
  }

  /** يكشف البريد المكرر (أدمن موجود أو دعوة بانتظار القبول) قبل الوصول للخادم */
  function duplicateEmailError(value: string): string | undefined {
    const normalized = value.trim().toLowerCase();
    if (!normalized) return undefined;
    if (admins.some((a) => a.email.toLowerCase() === normalized)) return t('admins.inviteDialog.emailExistingAdmin');
    const pending = invitations.find((i) => i.status === 'pending' && i.email.toLowerCase() === normalized);
    if (pending) return t('admins.inviteDialog.emailPendingInvite', { date: pending.sentAt.slice(0, 10) });
    return undefined;
  }

  function handleSubmit() {
    const digits = phone.replace(/\D/g, '').replace(/^0+/, '');
    const parsed = inviteAdminSchema.safeParse({ name, email, phone: digits, permissions });
    const flat = parsed.success ? {} : parsed.error.flatten().fieldErrors;
    const next: FieldErrors = {
      name: flat.name?.[0],
      email: flat.email?.[0] ?? duplicateEmailError(email),
      phone: flat.phone?.[0],
      permissions: flat.permissions?.[0],
    };
    setFieldErrors(next);
    if (!parsed.success || next.email) return;
    onSubmit({
      name: parsed.data.name,
      email: parsed.data.email,
      phone: digits ? formatPhone(countryCode, digits) : undefined,
      permissions: parsed.data.permissions,
    });
  }

  return (
    <DialogShell
      open={open}
      size="lg"
      busy={loading}
      icon={<UserPlus size={22} strokeWidth={2} />}
      title={t('admins.inviteDialog.title')}
      description={t('admins.inviteDialog.description')}
      onClose={onCancel}
      onSubmit={handleSubmit}
      footer={
        <>
          <Button type="submit" variant="primary" loading={loading}>
            {t('admins.inviteDialog.submit')}
          </Button>
          <Button variant="secondary" disabled={loading} onClick={onCancel}>
            {t('common.cancel')}
          </Button>
        </>
      }
    >
      {generalServerError && (
        <div className="mb-4">
          <Alert tone="danger">{generalServerError}</Alert>
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-0">
        <section className="flex min-w-0 flex-col lg:pe-6">
          <SectionTitle
            icon={<UserRound size={15} strokeWidth={2} />}
            title={t('admins.inviteDialog.detailsSection')}
            hint={t('admins.inviteDialog.detailsSectionHint')}
          />
          <div className="flex flex-col gap-4">
            <TextField
              id="invite-admin-name"
              label={t('admins.inviteDialog.nameLabel')}
              placeholder={t('admins.inviteDialog.namePlaceholder')}
              hint={t('admins.inviteDialog.nameHint')}
              value={name}
              error={fieldErrors.name}
              autoFocus
              onChange={(e: ChangeEvent<HTMLInputElement>) => {
                setName(e.target.value);
                clear('name');
              }}
              required
            />
            <TextField
              id="invite-admin-email"
              label={t('admins.inviteDialog.emailLabel')}
              type="email"
              dir="ltr"
              placeholder="name@example.com"
              value={email}
              error={fieldErrors.email ?? emailServerError}
              onChange={(e: ChangeEvent<HTMLInputElement>) => {
                setEmail(e.target.value);
                clear('email');
              }}
              onBlur={() => {
                const dup = duplicateEmailError(email);
                if (dup) setFieldErrors((prev) => ({ ...prev, email: dup }));
              }}
              required
            />
            <PhoneInput
              id="invite-admin-phone"
              label={t('admins.inviteDialog.phoneLabel')}
              hint={t('admins.inviteDialog.phoneHint')}
              placeholder="944 552 100"
              countryCode={countryCode}
              onCountryChange={(e) => setCountryCode(e.target.value)}
              value={phone}
              error={fieldErrors.phone}
              onChange={(e: ChangeEvent<HTMLInputElement>) => {
                setPhone(e.target.value);
                clear('phone');
              }}
            />
          </div>
        </section>

        <section className="flex min-w-0 flex-col border-border lg:border-s lg:ps-6">
          <SectionTitle
            icon={<ShieldCheck size={15} strokeWidth={2} />}
            title={t('admins.inviteDialog.permissionsSection')}
            hint={t('admins.inviteDialog.permissionsSectionHint')}
            aside={
              <span className="shrink-0 rounded-full bg-primary-soft px-2 py-0.5 text-[11px]/4 font-semibold text-primary-text tabular-nums">
                {t('admins.inviteDialog.selectedCount', { count: permissions.length, total: ASSIGNABLE_PERMISSIONS.length })}
              </span>
            }
          />
          <PermissionPicker
            idPrefix="invite-perm"
            layout="cards"
            showHeader={false}
            value={permissions}
            disabled={loading}
            error={fieldErrors.permissions}
            onChange={(next) => {
              setPermissions(next);
              clear('permissions');
            }}
          />
        </section>
      </div>
    </DialogShell>
  );
}
