import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import {
  Alert,
  Amount,
  Button,
  DatePicker,
  EmptyState,
  PhoneInput,
  Select,
  Stepper,
  Textarea,
  TextField,
} from '@/ui';
import { PATHS, shareholderDetailsPath } from '@/configs/paths';
import { PERM } from '@/configs/permissions';
import { useCan } from '@/hooks/useCan';
import { useHeaderMeta } from '@/layouts/DashboardLayout';
import { useAuthStore } from '@/store/authStore';
import type { Currency } from '@/types/money';
import { currencyLabel, normalizeAmountInput } from '@/utils';
import {
  createShareholder,
  DuplicateShareholderPhoneError,
  findShareholderByPhone,
  type CreatedShareholderResult,
} from '../services/shareholdersApi.ts';

type WizardStep = 0 | 1 | 2;

const CURRENCIES: Currency[] = ['USD', 'EUR', 'GOLD'];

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
 * شاشة «إضافة مساهم» بثلاث خطوات (F11 — /admin/shareholders/new):
 * 1) البيانات الأساسية (الاسم، الهاتف، تاريخ الانضمام، ملاحظات)
 * 2) رأس المال (الإيداع الأول الاختياري، العملة، تاريخ الإيداع الفعلي)
 * 3) المراجعة والحفظ، تليها شاشة النجاح بفتح صفحة المساهم أو الرجوع للقائمة
 */
export function AddShareholderPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const can = useCan();
  const currentUser = useAuthStore((s) => s.user);

  const canCreate = can(PERM.shareholdersCreate) || can(PERM.securityView);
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

  const [step, setStep] = useState<WizardStep>(0);

  // الخطوة 1: البيانات الأساسية
  const [name, setName] = useState('');
  const [countryCode, setCountryCode] = useState('+963');
  const [nationalPhone, setNationalPhone] = useState('');
  const [joinedAt, setJoinedAt] = useState(today);
  const [notes, setNotes] = useState('');

  // الخطوة 2: رأس المال (اختياري)
  const [amountInput, setAmountInput] = useState('');
  const [currency, setCurrency] = useState<Currency>('USD');
  const [depositDate, setDepositDate] = useState(today);
  const [depositDateTouched, setDepositDateTouched] = useState(false);

  // أخطاء التحقق
  const [nameError, setNameError] = useState<string | undefined>();
  const [phoneError, setPhoneError] = useState<string | undefined>();
  const [duplicateTarget, setDuplicateTarget] = useState<{ id: string; name: string } | null>(null);
  const [joinedAtError, setJoinedAtError] = useState<string | undefined>();
  const [amountError, setAmountError] = useState<string | undefined>();
  const [depositDateError, setDepositDateError] = useState<string | undefined>();
  const [submitError, setSubmitError] = useState<string | null>(null);

  // نتيجة الحفظ
  const [created, setCreated] = useState<CreatedShareholderResult | null>(null);

  const fullPhone = formatFullPhone(countryCode, nationalPhone);

  const parsedDeposit = useMemo(() => {
    const raw = amountInput.trim();
    if (!raw) return { valid: true, isZero: true, normalized: '0.00' };
    if (raw.startsWith('-')) return { valid: false, isZero: false, normalized: null };
    const normalized = normalizeAmountInput(raw);
    if (!normalized) return { valid: false, isZero: false, normalized: null };
    const isZero = /^0+\.00$/.test(normalized);
    return { valid: true, isZero, normalized };
  }, [amountInput]);

  const mutation = useMutation({
    mutationFn: createShareholder,
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'shareholders'] });
      setCreated(result);
    },
    onError: (err) => {
      if (err instanceof DuplicateShareholderPhoneError) {
        setDuplicateTarget({ id: err.existingId, name: err.existingName });
        setPhoneError(t('shareholders.addWizard.step1.phoneDuplicate', { name: err.existingName }));
        setStep(0);
        return;
      }
      setSubmitError(t('shareholders.addWizard.step3.submitError'));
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

  function validateStep1(): boolean {
    let ok = true;
    const trimmedName = name.trim();
    if (!trimmedName) {
      setNameError(t('shareholders.addWizard.step1.nameRequired'));
      ok = false;
    } else if (trimmedName.length < 2) {
      setNameError(t('shareholders.addWizard.step1.nameTooShort'));
      ok = false;
    } else {
      setNameError(undefined);
    }

    setDuplicateTarget(null);
    if (!isValidNationalPhone(nationalPhone)) {
      setPhoneError(t('shareholders.addWizard.step1.phoneInvalid'));
      ok = false;
    } else {
      const existing = findShareholderByPhone(fullPhone);
      if (existing) {
        setDuplicateTarget({ id: existing.id, name: existing.name });
        setPhoneError(t('shareholders.addWizard.step1.phoneDuplicate', { name: existing.name }));
        ok = false;
      } else {
        setPhoneError(undefined);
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

    return ok;
  }

  function validateStep2(): boolean {
    let ok = true;
    if (!parsedDeposit.valid) {
      setAmountError(t('shareholders.addWizard.step2.amountInvalid'));
      ok = false;
    } else {
      setAmountError(undefined);
    }

    if (!parsedDeposit.isZero) {
      if (!depositDate) {
        setDepositDateError(t('shareholders.addWizard.step2.depositDateRequired'));
        ok = false;
      } else if (depositDate > today) {
        setDepositDateError(t('shareholders.addWizard.step2.depositDateFuture'));
        ok = false;
      } else {
        setDepositDateError(undefined);
      }
    } else {
      setDepositDateError(undefined);
    }

    return ok;
  }

  function handleStep1Next(e: FormEvent) {
    e.preventDefault();
    if (!validateStep1()) return;
    if (!depositDateTouched) {
      setDepositDate(joinedAt);
    }
    setStep(1);
  }

  function handleStep2Next(e: FormEvent) {
    e.preventDefault();
    if (!validateStep2()) return;
    setSubmitError(null);
    setStep(2);
  }

  function handleFinalSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    const initialDeposit =
      parsedDeposit.valid && !parsedDeposit.isZero && parsedDeposit.normalized
        ? {
            amount: parsedDeposit.normalized,
            currency,
            effectiveDate: depositDate || joinedAt,
          }
        : null;

    mutation.mutate({
      name: name.trim(),
      phone: fullPhone,
      joinedAt,
      notes: notes.trim() || undefined,
      initialDeposit,
      createdBy: currentUser?.name ?? 'سامر خليل',
    });
  }

  // شاشة النجاح بعد الإضافة
  if (created) {
    return (
      <section className="mx-auto w-full max-w-160 rounded-md border border-border bg-surface p-6 shadow-card sm:p-8">
        <div className="mx-auto flex max-w-md flex-col items-center gap-5">
          <div className="w-full">
            <Alert tone="success" title={t('shareholders.addWizard.done.title')}>
              {created.initialDeposit ? (
                <p className="m-0 text-sm/6 text-text">
                  {t('shareholders.addWizard.done.bodyPrefix', { name: created.shareholder.name })}{' '}
                  <Amount
                    value={created.initialDeposit.amount}
                    currency={currencyLabel(created.initialDeposit.currency)}
                    tone="neutral"
                    size="sm"
                    className="font-semibold text-heading"
                  />
                  .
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

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <Button
              variant="primary"
              onClick={() => navigate(shareholderDetailsPath(created.shareholder.id))}
            >
              {t('shareholders.addWizard.done.openProfile')}
            </Button>
            <Button variant="secondary" onClick={() => navigate(PATHS.admin.shareholders)}>
              {t('shareholders.addWizard.done.backToList')}
            </Button>
          </div>
        </div>
      </section>
    );
  }

  const steps = [
    t('shareholders.addWizard.steps.basic'),
    t('shareholders.addWizard.steps.capital'),
    t('shareholders.addWizard.steps.review'),
  ];

  const hasInitialDeposit = parsedDeposit.valid && !parsedDeposit.isZero && !!parsedDeposit.normalized;

  return (
    <section className="mx-auto w-full max-w-160 rounded-md border border-border bg-surface p-5 shadow-card sm:p-7">
      <div className="flex flex-col gap-6">
        <Stepper steps={steps} current={step} />

        {step === 0 && (
          <form onSubmit={handleStep1Next} noValidate className="flex flex-col gap-4">
            <h2 className="m-0 text-base/6 font-semibold text-heading">
              {t('shareholders.addWizard.step1.heading')}
            </h2>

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
                  if (phoneError) setPhoneError(undefined);
                  setDuplicateTarget(null);
                }}
                onChange={(e) => {
                  setNationalPhone(e.target.value);
                  if (phoneError) setPhoneError(undefined);
                  setDuplicateTarget(null);
                }}
              />
              {duplicateTarget && (
                <Link
                  to={shareholderDetailsPath(duplicateTarget.id)}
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

            <Textarea
              id="add-sh-notes"
              label={t('shareholders.addWizard.step1.notesLabel')}
              placeholder={t('shareholders.addWizard.step1.notesPlaceholder')}
              value={notes}
              maxLength={500}
              rows={3}
              onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setNotes(e.target.value)}
            />

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <Button type="submit" variant="primary">
                {t('shareholders.addWizard.actions.next')}
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => navigate(PATHS.admin.shareholders)}
              >
                {t('shareholders.addWizard.actions.cancel')}
              </Button>
            </div>
          </form>
        )}

        {step === 1 && (
          <form onSubmit={handleStep2Next} noValidate className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <h2 className="m-0 text-base/6 font-semibold text-heading">
                {t('shareholders.addWizard.step2.heading')}
              </h2>
              <p className="m-0 text-sm/5.5 text-text-muted">
                {t('shareholders.addWizard.step2.subtitle')}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TextField
                id="add-sh-amount"
                label={t('shareholders.addWizard.step2.amountLabel')}
                placeholder={t('shareholders.addWizard.step2.amountPlaceholder')}
                dir="ltr"
                inputMode="decimal"
                value={amountInput}
                error={amountError}
                onChange={(e: ChangeEvent<HTMLInputElement>) => {
                  setAmountInput(e.target.value);
                  if (amountError) setAmountError(undefined);
                }}
              />

              <Select
                id="add-sh-currency"
                label={t('shareholders.addWizard.step2.currencyLabel')}
                value={currency}
                onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                  setCurrency(e.target.value as Currency)
                }
                options={CURRENCIES.map((c) => ({
                  value: c,
                  label: t(`shareholders.addWizard.step2.currencies.${c}`),
                }))}
              />
            </div>

            <DatePicker
              id="add-sh-deposit-date"
              label={t('shareholders.addWizard.step2.depositDateLabel')}
              hint={t('shareholders.addWizard.step2.depositDateHint')}
              value={depositDate}
              max={today}
              error={depositDateError}
              onChange={(e: ChangeEvent<HTMLInputElement>) => {
                setDepositDate(e.target.value);
                setDepositDateTouched(true);
                if (depositDateError) setDepositDateError(undefined);
              }}
            />

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex flex-wrap items-center gap-2">
                <Button type="submit" variant="primary">
                  {t('shareholders.addWizard.actions.next')}
                </Button>
                <Button type="button" variant="secondary" onClick={() => setStep(0)}>
                  {t('shareholders.addWizard.actions.prev')}
                </Button>
              </div>
              <Button
                type="button"
                variant="ghost"
                onClick={() => navigate(PATHS.admin.shareholders)}
              >
                {t('shareholders.addWizard.actions.cancel')}
              </Button>
            </div>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={handleFinalSubmit} noValidate className="flex flex-col gap-5">
            <h2 className="m-0 text-base/6 font-semibold text-heading">
              {t('shareholders.addWizard.step3.heading')}
            </h2>

            <dl className="m-0 grid grid-cols-1 gap-4 text-sm/5.5 sm:grid-cols-2">
              <div className="flex flex-col gap-0.5">
                <dt className="text-xs/4.5 text-text-muted">
                  {t('shareholders.addWizard.step1.nameLabel')}
                </dt>
                <dd className="m-0 font-semibold text-heading">{name.trim()}</dd>
              </div>

              <div className="flex flex-col gap-0.5">
                <dt className="text-xs/4.5 text-text-muted">
                  {t('shareholders.addWizard.step1.phoneLabel')}
                </dt>
                <dd className="m-0 font-semibold text-heading">
                  <bdi dir="ltr" className="tabular-nums">
                    {fullPhone}
                  </bdi>
                </dd>
              </div>

              <div className="flex flex-col gap-0.5">
                <dt className="text-xs/4.5 text-text-muted">
                  {t('shareholders.addWizard.step1.joinedAtLabel')}
                </dt>
                <dd className="m-0 font-semibold text-heading">
                  <bdi dir="ltr" className="tabular-nums">
                    {joinedAt}
                  </bdi>
                </dd>
              </div>

              {hasInitialDeposit && (
                <div className="flex flex-col gap-0.5">
                  <dt className="text-xs/4.5 text-text-muted">
                    {t('shareholders.addWizard.step2.depositDateLabel')}
                  </dt>
                  <dd className="m-0 font-semibold text-heading">
                    <bdi dir="ltr" className="tabular-nums">
                      {depositDate || joinedAt}
                    </bdi>
                  </dd>
                </div>
              )}

              {notes.trim() && (
                <div className="flex flex-col gap-0.5 sm:col-span-2">
                  <dt className="text-xs/4.5 text-text-muted">
                    {t('shareholders.addWizard.step1.notesLabel')}
                  </dt>
                  <dd className="m-0 text-text">{notes.trim()}</dd>
                </div>
              )}
            </dl>

            <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-sm bg-capital-soft px-4 py-3">
              <span className="text-sm/5.5 font-medium text-capital">
                {t('shareholders.addWizard.step3.initialDepositLabel')}
              </span>
              {hasInitialDeposit && parsedDeposit.normalized ? (
                <Amount
                  value={parsedDeposit.normalized}
                  currency={currencyLabel(currency)}
                  tone="capital"
                  size="md"
                  className="font-semibold"
                />
              ) : (
                <span className="text-sm/5.5 font-medium text-text-muted">
                  {t('shareholders.addWizard.step3.noInitialDeposit')}
                </span>
              )}
            </div>

            <Alert tone="info">
              {hasInitialDeposit
                ? t('shareholders.addWizard.step3.warningWithDeposit')
                : t('shareholders.addWizard.step3.warningNoDeposit')}
            </Alert>

            {submitError && <Alert tone="danger">{submitError}</Alert>}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <Button type="submit" variant="primary" loading={mutation.isPending}>
                  {mutation.isPending
                    ? t('shareholders.addWizard.step3.submitting')
                    : t('shareholders.addWizard.step3.submitButton')}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={mutation.isPending}
                  onClick={() => setStep(1)}
                >
                  {t('shareholders.addWizard.actions.prev')}
                </Button>
              </div>
              <Button
                type="button"
                variant="ghost"
                disabled={mutation.isPending}
                onClick={() => navigate(PATHS.admin.shareholders)}
              >
                {t('shareholders.addWizard.actions.cancel')}
              </Button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
