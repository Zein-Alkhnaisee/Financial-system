import { useMemo, useState, type ChangeEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Alert, Button, PhoneInput, TextField } from '@/ui';
import { PATHS } from '@/configs/paths';
import { PERM, type Permission } from '@/configs/permissions';
import { useCan } from '@/hooks/useCan';
import { useHeaderActions, useHeaderMeta } from '@/layouts/DashboardLayout';
import { PermissionPicker } from '../components/PermissionPicker.tsx';
import { inviteAdminSchema } from '../schemas/adminsSchemas.ts';
import { AdminsApiError, getAdminsAndInvitations, inviteAdmin } from '../services/adminsApi.ts';

type FieldErrors = { name?: string; email?: string; phone?: string; permissions?: string };

/** ‎+963 944 552 100 */
function formatPhone(code: string, digits: string): string {
  return `${code} ${digits.replace(/(\d{3})(?=\d)/g, '$1 ')}`;
}

/** 05.02 — صفحة كاملة لدعوة أدمن: البيانات ثم مصفوفة الصلاحيات الكاملة. عند النجاح تعود للقائمة وتعرض رابط الدعوة */
export function InviteAdminPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const can = useCan();
  const canManage = can(PERM.securityView) && can(PERM.invitesManage);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [countryCode, setCountryCode] = useState('+963');
  const [phone, setPhone] = useState('');
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  // للتحقق الفوري من تكرار البريد (أدمن موجود أو دعوة بانتظار القبول)
  const existing = useQuery({
    queryKey: ['admin', 'admins-invitations', 'default'],
    queryFn: () => getAdminsAndInvitations(),
    enabled: canManage,
  });

  const mutation = useMutation({
    mutationFn: inviteAdmin,
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'admins-invitations'] });
      navigate(PATHS.admin.security, { state: { invited: result } });
    },
  });

  useHeaderMeta({
    title: t('admins.invitePage.title'),
    breadcrumb: [
      { label: t('nav.home'), href: `#${PATHS.admin.home}` },
      { label: t('nav.security'), href: `#${PATHS.admin.security}` },
      { label: t('admins.invitePage.crumb') },
    ],
  });

  const back = useMemo(
    () => (
      <Button variant="secondary" size="sm" onClick={() => navigate(PATHS.admin.security)}>
        {t('admins.invitePage.back')}
      </Button>
    ),
    [navigate, t],
  );
  const hasHeaderSlot = useHeaderActions(back);

  if (!canManage) {
    return (
      <Alert tone="warning" title={t('admins.guard.title')}>
        {t('admins.guard.body')}
      </Alert>
    );
  }

  const serverError = mutation.error;
  const emailServerError =
    serverError instanceof AdminsApiError && serverError.field === 'email' ? serverError.message : undefined;
  const generalServerError = serverError && !emailServerError ? serverError.message : null;

  function clear(field: keyof FieldErrors) {
    if (fieldErrors[field]) setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    if (mutation.error) mutation.reset();
  }

  function duplicateEmailError(value: string): string | undefined {
    const normalized = value.trim().toLowerCase();
    if (!normalized || !existing.data) return undefined;
    if (existing.data.admins.some((a) => a.email.toLowerCase() === normalized)) {
      return t('admins.inviteDialog.emailExistingAdmin');
    }
    const pending = existing.data.invitations.find(
      (i) => i.status === 'pending' && i.email.toLowerCase() === normalized,
    );
    return pending ? t('admins.inviteDialog.emailPendingInvite', { date: pending.sentAt.slice(0, 10) }) : undefined;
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
    mutation.mutate({
      name: parsed.data.name,
      email: parsed.data.email,
      phone: digits ? formatPhone(countryCode, digits) : undefined,
      permissions: parsed.data.permissions,
    });
  }

  const loading = mutation.isPending;

  return (
    <div className="flex flex-col gap-5">
      {!hasHeaderSlot && <div>{back}</div>}

      <form
        noValidate
        aria-label={t('admins.invitePage.title')}
        className="mx-auto flex w-full max-w-5xl flex-col gap-6 rounded-md border border-border bg-surface p-4 shadow-card sm:p-6"
        onSubmit={(e) => {
          e.preventDefault();
          handleSubmit();
        }}
      >
        {generalServerError && <Alert tone="danger">{generalServerError}</Alert>}

        <section className="flex flex-col gap-4">
          <h2 className="m-0 text-base/6 font-semibold text-heading">{t('admins.invitePage.detailsTitle')}</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <TextField
              id="invite-admin-email"
              label={t('admins.inviteDialog.emailLabel')}
              type="email"
              dir="ltr"
              placeholder="name@example.com"
              hint={t('admins.invitePage.emailHint')}
              value={email}
              error={fieldErrors.email ?? emailServerError}
              autoFocus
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
            <TextField
              id="invite-admin-name"
              label={t('admins.inviteDialog.nameLabel')}
              placeholder={t('admins.inviteDialog.namePlaceholder')}
              hint={t('admins.inviteDialog.nameHint')}
              value={name}
              error={fieldErrors.name}
              onChange={(e: ChangeEvent<HTMLInputElement>) => {
                setName(e.target.value);
                clear('name');
              }}
              required
            />
            <PhoneInput
              id="invite-admin-phone"
              label={t('admins.invitePage.phoneLabel')}
              hint={t('admins.invitePage.phoneOptional')}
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

        <section className="flex flex-col gap-3 border-t border-border pt-5">
          <div className="flex flex-col gap-1">
            <h2 className="m-0 text-base/6 font-semibold text-heading">
              {t('admins.invitePage.matrixTitle')} <span className="text-danger">*</span>
            </h2>
            <p className="m-0 text-xs/5 text-text-muted">{t('admins.invitePage.matrixHint')}</p>
          </div>
          <PermissionPicker
            idPrefix="invite-perm"
            layout="matrix"
            value={permissions}
            disabled={loading}
            error={fieldErrors.permissions}
            onChange={(next) => {
              setPermissions(next);
              clear('permissions');
            }}
          />
        </section>

        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-5">
          <Button type="submit" variant="primary" loading={loading}>
            {t('admins.invitePage.submit')}
          </Button>
          <Button variant="secondary" disabled={loading} onClick={() => navigate(PATHS.admin.security)}>
            {t('admins.invitePage.back')}
          </Button>
        </div>
      </form>
    </div>
  );
}
