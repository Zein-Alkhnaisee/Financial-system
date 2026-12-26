import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import {
  Alert,
  Amount,
  Button,
  Checkbox,
  ConfirmDialog,
  DatePicker,
  EmptyState,
  PhoneInput,
  Select,
  TextField,
} from '@/ui';
import { isApiError } from '@/api';
import { env } from '@/configs/env';
import { PATHS, shareholderDetailsPath, shareholderInvitationsPath } from '@/configs/paths';
import { PERM } from '@/configs/permissions';
import { useCan } from '@/hooks/useCan';
import { useHeaderActions, useHeaderMeta } from '@/layouts/DashboardLayout';
import { useAuthStore } from '@/store/authStore';
import type { Currency } from '@/types/money';
import { useActiveCurrencies } from '../hooks/useActiveCurrencies.ts';
import { currencyLabel, normalizeAmountInput } from '@/utils';
import {
  createShareholder,
  DuplicateShareholderPhoneError,
  findShareholderByPhone,
  type CreatedShareholderResult,
  type InitialDeposit,
} from '../services/shareholdersApi.ts';

const CARD = 'flex flex-col gap-4 rounded-md border border-border bg-surface p-4 shadow-card sm:p-6';
/** رقم مساهم موجود في البيانات التجريبية، لمعاينة حالة التكرار (02.01) */
const DUPLICATE_PREVIEW_PHONE = '944 100 246';

interface CapitalRow {
  id: number;
  currency: Currency;
  amount: string;
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function formatFullPhone(dial: string, national: string): string {
  const cleanNational = national.trim().replace(/\s+/g, ' ');
  return cleanNational ? `${dial} ${cleanNational}` : '';
}

function isValidNationalPhone(national: string): boolean {
  const digits = national.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
}

/**
 * شاشة «إضافة مساهم جديد» في صفحة واحدة (Figma 02.01 — /admin/shareholders/new):
 * البيانات الأساسية + رأس مال افتتاحي اختياري بأكثر من عملة.
 * وجود أي مبلغ يتطلب تأكيدًا قبل الحفظ لأنه حركة مالية.
 */
export function AddShareholderPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const can = useCan();
  const currentUser = useAuthStore((s) => s.user);

  const canCreate = can(PERM.shareholdersCreate) || can(PERM.securityView);
  const canInvite = can(PERM.shareholderInvitesManage);
  const today = useMemo(() => todayIso(), []);

  useHeaderMeta(
    useMemo(
      () => ({
        title: t('shareholders.addWizard.title'),
        breadcrumb: [
          { label: t('nav.shareholders'), href: `#${PATHS.admin.shareholders}` },
          { label: t('shareholders.addWizard.title') },
        ],
      }),
      [t],
    ),
  );

  useHeaderActions(
    useMemo(
      () => (
        <Button variant="secondary" onClick={() => navigate(PATHS.admin.shareholders)}>
          {t('shareholders.addWizard.backButton')}
        </Button>
      ),
      [navigate, t],
    ),
  );

  const [name, setName] = useState('');
  const [countryCode, setCountryCode] = useState('+963');
  const [nationalPhone, setNationalPhone] = useState('');
  const [joinedAt, setJoinedAt] = useState(today);
  const [notes, setNotes] = useState('');
  const [rows, setRows] = useState<CapitalRow[]>([{ id: 1, currency: 'USD', amount: '' }]);

  const [sendInvitation, setSendInvitation] = useState(false);

  const [nameError, setNameError] = useState<string | undefined>();
  const [phoneError, setPhoneError] = useState<string | undefined>();
  const [duplicateTarget, setDuplicateTarget] = useState<{ id: string; name: string } | null>(null);
  const [joinedAtError, setJoinedAtError] = useState<string | undefined>();
  const [rowErrors, setRowErrors] = useState<Record<number, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [pendingDeposits, setPendingDeposits] = useState<InitialDeposit[] | null>(null);
  const [created, setCreated] = useState<CreatedShareholderResult | null>(null);

  const fullPhone = formatFullPhone(countryCode, nationalPhone);
  const usedCurrencies = rows.map((r) => r.currency);
  const { codes: CURRENCIES, labelOf: currencyName } = useActiveCurrencies();
  const freeCurrency = CURRENCIES.find((c) => !usedCurrencies.includes(c));

  function showDuplicate(existing: { id: string; name: string }) {
    setDuplicateTarget({ id: existing.id, name: existing.name });
    setPhoneError(t('shareholders.addWizard.step1.phoneDuplicate', { name: existing.name }));
  }

  function clearPhoneError() {
    setPhoneError(undefined);
    setDuplicateTarget(null);
  }

  const mutation = useMutation({
    mutationFn: createShareholder,
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'shareholders'] });
      setPendingDeposits(null);
      setCreated(result);
    },
    onError: (err) => {
      setPendingDeposits(null);
      if (err instanceof DuplicateShareholderPhoneError) {
        showDuplicate({ id: err.existingId, name: err.existingName });
        return;
      }
      setSubmitError(isApiError(err) ? err.message : t('shareholders.addWizard.step3.submitError'));
    },
  });

  if (!canCreate) {
    return (
      <div className="mx-auto w-full max-w-160 rounded-md border border-border bg-surface p-6 shadow-card">
        <EmptyState
          title={t('shareholders.addWizard.guardTitle')}
          description={t('shareholders.addWizard.guardBody')}
          action={
            <Button variant="secondary" onClick={() => navigate(PATHS.admin.shareholders)}>
              {t('shareholders.addWizard.done.backToList')}
            </Button>
          }
        />
      </div>
    );
  }

  /** يتحقق من كل الحقول ويعيد الإيداعات، أو null عند وجود خطأ */
  function validate(): InitialDeposit[] | null {
    let ok = true;
    const trimmedName = name.trim();
    if (!trimmedName) {
      setNameError(t('shareholders.addWizard.step1.nameRequired'));
      ok = false;
    } else if (trimmedName.length < 3 || trimmedName.length > 150) {
      setNameError(t('shareholders.addWizard.step1.nameTooShort'));
      ok = false;
    } else {
      setNameError(undefined);
    }

    clearPhoneError();
    if (!isValidNationalPhone(nationalPhone)) {
      setPhoneError(t('shareholders.addWizard.step1.phoneInvalid'));
      ok = false;
    } else {
      const existing = findShareholderByPhone(fullPhone);
      if (existing) {
        showDuplicate(existing);
        ok = false;
      }
    }

    if (!joinedAt) {
      setJoinedAtError(t('shareholders.addWizard.step1.joinedAtRequired'));
      ok = false;
    } else if (joinedAt > today) {
      setJoinedAtError(t('shareholders.addWizard.step1.joinedAtFuture'));
      ok = false;
    } else {
      setJoinedAtError(undefined);
    }

    const nextRowErrors: Record<number, string> = {};
    const deposits: InitialDeposit[] = [];
    for (const row of rows) {
      const raw = row.amount.trim();
      if (!raw) continue;
      const normalized = raw.startsWith('-') ? null : normalizeAmountInput(raw);
      if (!normalized) {
        nextRowErrors[row.id] = t('shareholders.addWizard.step2.amountInvalid');
        ok = false;
      } else if (normalized !== '0.00') {
        deposits.push({ amount: normalized, currency: row.currency, effectiveDate: joinedAt });
      }
    }
    setRowErrors(nextRowErrors);

    return ok ? deposits : null;
  }

  function save(deposits: InitialDeposit[]) {
    mutation.mutate({
      name: name.trim(),
      phone: fullPhone,
      joinedAt,
      notes: notes.trim() || undefined,
      initialDeposits: deposits,
      sendInvitation: canInvite && sendInvitation,
      createdBy: currentUser?.name ?? 'سامر خليل',
    });
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    const deposits = validate();
    if (!deposits) return;
    if (deposits.length === 0) save(deposits);
    else setPendingDeposits(deposits);
  }

  function updateRow(id: number, patch: Partial<CapitalRow>) {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    setRowErrors((prev) => ({ ...prev, [id]: '' }));
  }

  if (created) {
    return (
      <section className="mx-auto w-full max-w-160 rounded-md border border-border bg-surface p-6 shadow-card sm:p-8">
        <div className="mx-auto flex max-w-md flex-col items-center gap-5">
          <div className="w-full">
            <Alert tone="success" title={t('shareholders.addWizard.done.title')}>
              {created.initialDeposits.length > 0 ? (
                <p className="m-0 text-sm/6 text-text">
                  {t('shareholders.addWizard.done.bodyPrefix', { name: created.shareholder.name })}{' '}
                  {created.initialDeposits.map((d) => (
                    <Amount
                      key={d.currency}
                      value={d.amount}
                      currency={currencyLabel(d.currency)}
                      tone="neutral"
                      size="sm"
                      className="me-2 font-semibold text-heading"
                    />
                  ))}
                </p>
              ) : (
                <p className="m-0 text-sm/6 text-text">
                  {t('shareholders.addWizard.done.bodyNoDeposit', {
                    name: created.shareholder.name,
                  })}
                </p>
              )}
            </Alert>
          </div>
          {sendInvitation && (
            <div className="w-full">
              <Alert
                tone={created.invited ? 'info' : 'warning'}
                title={t(`shareholders.addWizard.invite.${created.invited ? 'sentTitle' : 'notSentTitle'}`)}
              >
                {t(`shareholders.addWizard.invite.${created.invited ? 'sentBody' : 'notSentBody'}`)}
              </Alert>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {/* ملف المساهم لا endpoint له بعد */}
            {env.useMocks && (
              <Button
                variant="primary"
                onClick={() => navigate(shareholderDetailsPath(created.shareholder.id))}
              >
                {t('shareholders.addWizard.done.openProfile')}
              </Button>
            )}
            {can(PERM.shareholderInvitesView) && (
              <Button
                variant={env.useMocks ? 'secondary' : 'primary'}
                onClick={() =>
                  navigate(shareholderInvitationsPath(created.shareholder.id), {
                    state: { name: created.shareholder.name },
                  })
                }
              >
                {t('shareholders.invitations.open')}
              </Button>
            )}
            <Button variant="secondary" onClick={() => navigate(PATHS.admin.shareholders)}>
              {t('shareholders.addWizard.done.backToList')}
            </Button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mx-auto flex w-full max-w-240 flex-col gap-5">
      {env.useMocks && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-surface px-4 py-3 shadow-card sm:px-6">
          <span className="text-sm/5.5 font-medium text-text-muted">
            {t('shareholders.addWizard.preview.title')}
          </span>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant={duplicateTarget ? 'ghost' : 'primary'}
              aria-pressed={!duplicateTarget}
              onClick={() => {
                setNationalPhone('');
                clearPhoneError();
              }}
            >
              {t('shareholders.addWizard.preview.normal')}
            </Button>
            <Button
              type="button"
              size="sm"
              variant={duplicateTarget ? 'primary' : 'ghost'}
              aria-pressed={!!duplicateTarget}
              onClick={() => {
                setCountryCode('+963');
                setNationalPhone(DUPLICATE_PREVIEW_PHONE);
                const existing = findShareholderByPhone(
                  formatFullPhone('+963', DUPLICATE_PREVIEW_PHONE),
                );
                if (existing) showDuplicate(existing);
              }}
            >
              {t('shareholders.addWizard.preview.duplicate')}
            </Button>
          </div>
        </section>
      )}

      <section className={CARD} aria-labelledby="add-sh-basic-title">
        <h2 id="add-sh-basic-title" className="m-0 text-base/6 font-semibold text-heading">
          {t('shareholders.addWizard.step1.heading')}
        </h2>

        <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
          <TextField
            id="add-sh-name"
            label={t('shareholders.addWizard.step1.nameLabel')}
            placeholder={t('shareholders.addWizard.step1.namePlaceholder')}
            value={name}
            error={nameError}
            required
            onChange={(e: ChangeEvent<HTMLInputElement>) => {
              setName(e.target.value);
              if (nameError) setNameError(undefined);
            }}
          />

          <div className="flex flex-col gap-1.5">
            <PhoneInput
              id="add-sh-phone"
              label={t('shareholders.addWizard.step1.phoneLabel')}
              placeholder={t('shareholders.addWizard.step1.phonePlaceholder')}
              hint={t('shareholders.addWizard.step1.phoneHint')}
              error={phoneError}
              required
              countryCode={countryCode}
              value={nationalPhone}
              onCountryChange={(e) => {
                setCountryCode(e.target.value);
                clearPhoneError();
              }}
              onChange={(e) => {
                setNationalPhone(e.target.value);
                clearPhoneError();
              }}
            />
            {duplicateTarget && (
              <Link
                to={shareholderDetailsPath(duplicateTarget.id)}
                state={{ name: duplicateTarget.name }}
                className="w-fit text-xs/5 font-medium text-primary-text no-underline hover:underline"
              >
                {t('shareholders.addWizard.step1.viewExisting')} ({duplicateTarget.name})
              </Link>
            )}
          </div>

          <DatePicker
            id="add-sh-joined"
            label={t('shareholders.addWizard.step1.joinedAtLabel')}
            hint={t('shareholders.addWizard.step1.joinedAtHint')}
            value={joinedAt}
            max={today}
            error={joinedAtError}
            required
            onChange={(e: ChangeEvent<HTMLInputElement>) => {
              setJoinedAt(e.target.value);
              if (joinedAtError) setJoinedAtError(undefined);
            }}
          />

          <TextField
            id="add-sh-notes"
            label={t('shareholders.addWizard.step1.notesLabel')}
            placeholder={t('shareholders.addWizard.step1.notesPlaceholder')}
            value={notes}
            maxLength={500}
            onChange={(e: ChangeEvent<HTMLInputElement>) => setNotes(e.target.value)}
          />
        </div>
      </section>

      <section className={CARD} aria-labelledby="add-sh-capital-title">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <h2 id="add-sh-capital-title" className="m-0 text-base/6 font-semibold text-heading">
              {t('shareholders.addWizard.capital.title')}
            </h2>
            <p className="m-0 text-xs/5 text-text-muted">
              {t('shareholders.addWizard.step2.subtitle')}
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={!freeCurrency}
            onClick={() => {
              if (!freeCurrency) return;
              setRows((prev) => [
                ...prev,
                {
                  id: Math.max(0, ...prev.map((r) => r.id)) + 1,
                  currency: freeCurrency,
                  amount: '',
                },
              ]);
            }}
          >
            {t('shareholders.addWizard.capital.add')}
          </Button>
        </div>

        {rows.map((row) => (
          <div
            key={row.id}
            className="grid grid-cols-1 items-start gap-3 sm:grid-cols-[1fr_1fr_auto]"
          >
            <Select
              id={`add-sh-currency-${row.id}`}
              label={t('shareholders.addWizard.step2.currencyLabel')}
              value={row.currency}
              onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                updateRow(row.id, { currency: e.target.value as Currency })
              }
              options={CURRENCIES.filter(
                (c) => c === row.currency || !usedCurrencies.includes(c),
              ).map((c) => ({ value: c, label: currencyName(c) }))}
            />
            <TextField
              id={`add-sh-amount-${row.id}`}
              label={t('shareholders.addWizard.capital.amountLabel')}
              placeholder={t('shareholders.addWizard.step2.amountPlaceholder')}
              dir="ltr"
              inputMode="decimal"
              value={row.amount}
              error={rowErrors[row.id] || undefined}
              onChange={(e: ChangeEvent<HTMLInputElement>) =>
                updateRow(row.id, { amount: e.target.value })
              }
            />
            <Button
              type="button"
              variant="ghost"
              className="text-danger! enabled:hover:bg-danger-soft sm:mt-6.5"
              onClick={() => setRows((prev) => prev.filter((r) => r.id !== row.id))}
            >
              {t('shareholders.addWizard.capital.remove')}
            </Button>
          </div>
        ))}
        {canInvite && (
          <div className="rounded-sm border border-border bg-surface-2 px-4 py-2.5">
            <Checkbox
              id="add-sh-invite"
              label={t('shareholders.addWizard.invite.label')}
              description={t('shareholders.addWizard.invite.hint')}
              checked={sendInvitation}
              onChange={(e: ChangeEvent<HTMLInputElement>) => setSendInvitation(e.target.checked)}
            />
          </div>
        )}
      </section>

      {submitError && <Alert tone="danger">{submitError}</Alert>}

      <div className="flex flex-wrap items-center gap-2.5">
        <Button type="submit" variant="primary" loading={mutation.isPending}>
          {mutation.isPending
            ? t('shareholders.addWizard.step3.submitting')
            : t('shareholders.addWizard.submit')}
        </Button>
        <Button
          type="button"
          variant="secondary"
          disabled={mutation.isPending}
          onClick={() => navigate(PATHS.admin.shareholders)}
        >
          {t('shareholders.addWizard.actions.cancel')}
        </Button>
      </div>

      <ConfirmDialog
        open={pendingDeposits != null}
        id="confirm-add-shareholder"
        title={t('shareholders.addWizard.confirm.title', { name: name.trim() })}
        confirmLabel={t('shareholders.addWizard.submit')}
        cancelLabel={t('common.cancel')}
        loading={mutation.isPending}
        onCancel={() => setPendingDeposits(null)}
        onConfirm={() => pendingDeposits && save(pendingDeposits)}
      >
        <div className="flex flex-col gap-3">
          <ul className="m-0 flex list-none flex-col gap-2 rounded-sm bg-capital-soft px-4 py-3">
            {pendingDeposits?.map((d) => (
              <li key={d.currency} className="flex items-baseline justify-between gap-2">
                <span className="text-capital">
                  {currencyName(d.currency)}
                </span>
                <Amount
                  value={d.amount}
                  currency={currencyLabel(d.currency)}
                  tone="capital"
                  size="md"
                  className="font-semibold"
                />
              </li>
            ))}
          </ul>
          <span>{t('shareholders.addWizard.step3.warningWithDeposit')}</span>
        </div>
      </ConfirmDialog>
    </form>
  );
}
