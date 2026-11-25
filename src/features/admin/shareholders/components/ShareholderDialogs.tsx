import { useState } from 'react';
import {
  Ban,
  Calendar,
  CheckCircle2,
  FileText,
  History,
  Info,
  RotateCcw,
  UserCheck,
  UserCog,
  UserX,
  Wallet,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  Amount,
  Button,
  COUNTRIES,
  DatePicker,
  PhoneInput,
  Select,
  StatusBadge,
  Textarea,
  TextField,
} from '@/ui';
import { DialogShell } from '@/features/admin/admins/components/DialogShell';
import type { Currency } from '@/types/money';
import { currencyLabel, normalizeAmountInput } from '@/utils';
import type { ShareholderRecord } from '../types/shareholders.types.ts';

export interface DepositCapitalPayload {
  shareholderId: string;
  currency: Currency;
  amount: string;
  date: string;
  note: string;
}

/** بطاقة تعريف بالمساهم داخل نوافذ الإجراءات والتأكيد (مطابقة لبطاقة الأدمن في نوافذ الدعوات) */
function ShareholderIdentityCard({
  shareholder,
  activeCurrency,
}: {
  shareholder: ShareholderRecord;
  activeCurrency?: Currency;
}) {
  const { t } = useTranslation();
  const wallet =
    (activeCurrency && shareholder.wallets.find((w) => w.currency === activeCurrency)) ||
    shareholder.wallets[0];

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-surface-2/60 p-3">
      <div className="flex min-w-0 items-center gap-3">
        <span
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-surface to-surface-2 text-sm font-semibold text-primary-text shadow-sm ring-1 ring-border"
          aria-hidden="true"
        >
          {shareholder.name.trim().charAt(0)}
        </span>
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-semibold text-heading">{shareholder.name}</span>
          <bdi dir="ltr" className="w-fit max-w-full truncate text-xs tabular-nums text-text-muted">
            {shareholder.accountNumber}
          </bdi>
        </div>
      </div>

      {activeCurrency && wallet ? (
        <div className="flex shrink-0 flex-col items-end text-end">
          <Amount
            value={wallet.capital}
            currency={wallet.currency === 'GOLD' ? currencyLabel('GOLD') : wallet.currency}
            tone="capital"
          />
          <span className="text-[11px]/4 text-text-muted">{t('shareholders.columns.capital')}</span>
        </div>
      ) : (
        <StatusBadge status={shareholder.status} label={t(`status.${shareholder.status}`)} />
      )}
    </div>
  );
}

interface DepositCapitalDialogProps {
  shareholder: ShareholderRecord | null;
  onCancel: () => void;
  onConfirmDeposit: (payload: DepositCapitalPayload) => void;
}

/**
 * نافذة «تسجيل إيداع رأس مال» مع خطوة التأكيد المالي بنفس قالب نوافذ الأدمن والدعوات (DialogShell)
 */
export function DepositCapitalDialog({
  shareholder,
  onCancel,
  onConfirmDeposit,
}: DepositCapitalDialogProps) {
  const { t } = useTranslation();
  const defaultCurrency: Currency = shareholder?.wallets[0]?.currency ?? 'USD';

  const [currency, setCurrency] = useState<Currency>(defaultCurrency);
  const [amountInput, setAmountInput] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState('');
  const [amountError, setAmountError] = useState<string | undefined>();
  const [dateError, setDateError] = useState<string | undefined>();
  const [pendingConfirm, setPendingConfirm] = useState<DepositCapitalPayload | null>(null);

  if (!shareholder) return null;

  const hasMultipleWallets = shareholder.wallets.length > 1;
  const activeCurrencyLabel = currency === 'GOLD' ? currencyLabel('GOLD') : currency;

  const handleContinue = () => {
    const normalized = normalizeAmountInput(amountInput);
    if (!normalized || /^0+\.00$/.test(normalized)) {
      setAmountError(t('shareholders.depositDialog.amountError'));
      return;
    }
    setAmountError(undefined);

    if (!date) {
      setDateError(t('shareholders.depositDialog.dateError'));
      return;
    }
    setDateError(undefined);

    setPendingConfirm({
      shareholderId: shareholder.id,
      currency,
      amount: normalized,
      date,
      note: note.trim() || t('shareholders.depositDialog.defaultNote'),
    });
  };

  if (pendingConfirm) {
    const confirmCurrLabel =
      pendingConfirm.currency === 'GOLD'
        ? currencyLabel('GOLD')
        : pendingConfirm.currency;

    return (
      <DialogShell
        open
        role="alertdialog"
        tone="success"
        headerTone="brand"
        icon={<CheckCircle2 size={22} strokeWidth={2} />}
        title={t('shareholders.depositDialog.confirmTitle')}
        description={t('shareholders.depositDialog.confirmBody', {
          name: shareholder.name,
          date: pendingConfirm.date,
        })}
        onClose={() => setPendingConfirm(null)}
        footer={
          <>
            <Button variant="primary" onClick={() => onConfirmDeposit(pendingConfirm)}>
              <CheckCircle2 size={15} aria-hidden="true" />
              {t('shareholders.depositDialog.confirmSubmit')}
            </Button>
            <Button variant="secondary" onClick={() => setPendingConfirm(null)}>
              {t('common.cancel')}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3.5">
          <ShareholderIdentityCard
            shareholder={shareholder}
            activeCurrency={pendingConfirm.currency}
          />

          {/* بطاقة مبلغ الإيداع بلون رأس المال */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-capital/35 bg-capital-soft/55 p-3.5">
            <div className="flex items-center gap-2.5">
              <span
                className="inline-flex size-9 shrink-0 items-center justify-center rounded-sm border border-capital/25 bg-surface text-capital"
                aria-hidden="true"
              >
                <Wallet size={17} strokeWidth={2} />
              </span>
              <span className="text-xs/4.5 font-semibold text-capital">
                {t('shareholders.depositDialog.confirmAmountLabel')}
              </span>
            </div>
            <Amount
              value={pendingConfirm.amount}
              currency={confirmCurrLabel}
              tone="capital"
              size="lg"
            />
          </div>

          {/* تفاصيل الحركة */}
          <div className="divide-y divide-border rounded-md border border-border bg-surface-2/50 text-xs/5">
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5">
              <span className="flex items-center gap-2 text-text-muted">
                <Calendar size={14} className="text-primary-text" aria-hidden="true" />
                {t('shareholders.depositDialog.dateLabel')}
              </span>
              <bdi dir="ltr" className="font-semibold tabular-nums text-heading">
                {pendingConfirm.date}
              </bdi>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5">
              <span className="flex shrink-0 items-center gap-2 text-text-muted">
                <FileText size={14} className="text-primary-text" aria-hidden="true" />
                {t('shareholders.depositDialog.noteLabel')}
              </span>
              <span className="break-words text-end font-semibold text-heading">{pendingConfirm.note}</span>
            </div>
          </div>
        </div>
      </DialogShell>
    );
  }

  return (
    <DialogShell
      open
      size="lg"
      headerTone="brand"
      icon={<Wallet size={22} strokeWidth={2} />}
      title={t('shareholders.depositDialog.title')}
      description={t('shareholders.depositDialog.description', { name: shareholder.name })}
      onClose={onCancel}
      onSubmit={handleContinue}
      footer={
        <>
          <Button type="submit" variant="primary">
            {t('shareholders.depositDialog.continue')}
          </Button>
          <Button type="button" variant="secondary" onClick={onCancel}>
            {t('common.cancel')}
          </Button>
        </>
      }
    >
      <div className="grid gap-5 md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] md:gap-0">
        {/* العمود الأيمن: المساهم والمبلغ والتاريخ */}
        <div className="flex min-w-0 flex-col gap-4 md:pe-6">
          <ShareholderIdentityCard shareholder={shareholder} activeCurrency={currency} />

          {hasMultipleWallets && (
            <Select
              id="deposit-currency"
              label={t('shareholders.filters.currencyLabel')}
              value={currency}
              onChange={(e) => setCurrency(e.target.value as Currency)}
              options={shareholder.wallets.map((w) => ({
                value: w.currency,
                label: w.currency === 'GOLD' ? `GOLD (${currencyLabel('GOLD')})` : w.currency,
              }))}
            />
          )}

          <TextField
            id="deposit-amount"
            label={t('shareholders.depositDialog.amountLabel', { currency: activeCurrencyLabel })}
            dir="ltr"
            inputMode="decimal"
            value={amountInput}
            onChange={(e) => {
              setAmountInput(e.target.value);
              if (amountError) setAmountError(undefined);
            }}
            error={amountError}
            hint={t('shareholders.depositDialog.amountHint')}
            autoFocus
          />

          <DatePicker
            id="deposit-date"
            label={t('shareholders.depositDialog.dateLabel')}
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              if (dateError) setDateError(undefined);
            }}
            error={dateError}
            hint={t('shareholders.depositDialog.dateHint')}
          />
        </div>

        {/* العمود الأيسر: البيان */}
        <div className="flex min-w-0 flex-col border-border md:border-s md:ps-6 [&_textarea]:min-h-40">
          <Textarea
            id="deposit-note"
            label={t('shareholders.depositDialog.noteLabel')}
            rows={7}
            maxLength={200}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            hint={t('shareholders.depositDialog.noteHint')}
          />
        </div>
      </div>
    </DialogShell>
  );
}

const SUSPEND_ICONS = [Ban, History, RotateCcw];

interface ShareholderStatusDialogProps {
  shareholder: ShareholderRecord | null;
  onCancel: () => void;
  onConfirm: (shareholder: ShareholderRecord) => void;
}

/**
 * نافذة «إيقاف المساهم؟» أو «إعادة تفعيل المساهم؟» بنفس تصميم نوافذ الأدمن والدعوات (DialogShell)
 */
export function ShareholderStatusDialog({
  shareholder,
  onCancel,
  onConfirm,
}: ShareholderStatusDialogProps) {
  const { t } = useTranslation();
  if (!shareholder) return null;

  const isSuspended = shareholder.status === 'suspended';

  if (isSuspended) {
    return (
      <DialogShell
        open
        role="alertdialog"
        tone="success"
        headerTone="brand"
        icon={<UserCheck size={22} strokeWidth={2} />}
        title={t('shareholders.statusDialog.reactivateTitle', { name: shareholder.name })}
        onClose={onCancel}
        footer={
          <>
            <Button variant="primary" onClick={() => onConfirm(shareholder)}>
              <UserCheck size={15} aria-hidden="true" />
              {t('shareholders.statusDialog.reactivateConfirm')}
            </Button>
            <Button variant="secondary" onClick={onCancel}>
              {t('common.cancel')}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3.5">
          <ShareholderIdentityCard shareholder={shareholder} />
          <div className="flex items-start gap-2.5 rounded-lg border border-info/20 bg-info-soft p-3">
            <Info size={16} strokeWidth={2} className="mt-0.5 shrink-0 text-info" aria-hidden="true" />
            <p className="m-0 text-[13px]/5.5 text-text">
              {t('shareholders.statusDialog.reactivateBody')}
            </p>
          </div>
        </div>
      </DialogShell>
    );
  }

  const points = t('shareholders.statusDialog.suspendPoints', {
    returnObjects: true,
  }) as string[];

  return (
    <DialogShell
      open
      role="alertdialog"
      tone="danger"
      headerTone="danger"
      icon={<UserX size={22} strokeWidth={2} />}
      title={t('shareholders.statusDialog.suspendTitle', { name: shareholder.name })}
      onClose={onCancel}
      footer={
        <>
          <Button variant="danger" onClick={() => onConfirm(shareholder)}>
            {t('shareholders.actions.suspend')}
          </Button>
          <Button variant="secondary" onClick={onCancel}>
            {t('common.cancel')}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3.5">
        <ShareholderIdentityCard shareholder={shareholder} />
        <section className="flex flex-col gap-2.5 rounded-lg border border-border/80 bg-surface-2/35 p-3">
          <h3 className="m-0 text-xs font-semibold text-text-muted">
            {t('shareholders.statusDialog.suspendIntro')}
          </h3>
          <ol className="m-0 flex list-none flex-col gap-2.5 p-0">
            {points.map((point, i) => {
              const Icon = SUSPEND_ICONS[i] ?? Info;
              return (
                <li key={point} className="flex items-start gap-2.5">
                  <span
                    className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-danger-soft text-danger"
                    aria-hidden="true"
                  >
                    <Icon size={15} strokeWidth={2} />
                  </span>
                  <span className="pt-0.5 text-[13px]/5 text-text sm:text-sm/5.5">{point}</span>
                </li>
              );
            })}
          </ol>
        </section>
      </div>
    </DialogShell>
  );
}

function splitInternationalPhone(raw: string): { countryCode: string; national: string } {
  const trimmed = raw.trim();
  const matched = [...COUNTRIES]
    .sort((a, b) => b.dial.length - a.dial.length)
    .find((c) => trimmed.startsWith(c.dial));
  if (matched) {
    return {
      countryCode: matched.dial,
      national: trimmed.slice(matched.dial.length).trim(),
    };
  }
  return { countryCode: '+963', national: trimmed };
}

interface EditShareholderDialogProps {
  shareholder: ShareholderRecord | null;
  onCancel: () => void;
  onSave: (
    shareholderId: string,
    patch: { name: string; phone: string; notes: string },
  ) => void;
}

/**
 * نافذة «تعديل بيانات المساهم» بنفس قالب نوافذ الأدمن والدعوات (DialogShell)
 */
export function EditShareholderDialog({
  shareholder,
  onCancel,
  onSave,
}: EditShareholderDialogProps) {
  const { t } = useTranslation();
  const initialPhone = splitInternationalPhone(shareholder?.phone ?? '+963 944 123 456');

  const [name, setName] = useState(shareholder?.name ?? '');
  const [countryCode, setCountryCode] = useState(initialPhone.countryCode);
  const [nationalPhone, setNationalPhone] = useState(initialPhone.national);
  const [notes, setNotes] = useState(shareholder?.notes ?? '');
  const [nameError, setNameError] = useState<string | undefined>();

  if (!shareholder) return null;

  const handleSubmit = () => {
    if (!name.trim()) {
      setNameError(t('shareholders.editDialog.nameError'));
      return;
    }
    const fullPhone = `${countryCode} ${nationalPhone.trim()}`.trim();
    onSave(shareholder.id, {
      name: name.trim(),
      phone: fullPhone,
      notes: notes.trim(),
    });
  };

  return (
    <DialogShell
      open
      size="lg"
      headerTone="brand"
      icon={<UserCog size={22} strokeWidth={2} />}
      title={t('shareholders.editDialog.title', { name: shareholder.name })}
      onClose={onCancel}
      onSubmit={handleSubmit}
      footer={
        <>
          <Button type="submit" variant="primary">
            {t('shareholders.editDialog.saveChanges')}
          </Button>
          <Button type="button" variant="secondary" onClick={onCancel}>
            {t('common.cancel')}
          </Button>
        </>
      }
    >
      <div className="grid gap-5 md:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)] md:gap-0">
        {/* العمود الأيمن: بطاقة المساهم، الاسم الكامل، رقم الهاتف، تاريخ الانضمام */}
        <div className="flex min-w-0 flex-col gap-4 md:pe-6">
          <ShareholderIdentityCard shareholder={shareholder} />

          <TextField
            id="edit-shareholder-name"
            label={t('shareholders.editDialog.fullNameLabel')}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (nameError) setNameError(undefined);
            }}
            error={nameError}
            autoFocus
          />

          <PhoneInput
            id="edit-shareholder-phone"
            label={t('shareholders.editDialog.phoneLabel')}
            countryCode={countryCode}
            onCountryChange={(e) => setCountryCode(e.target.value)}
            value={nationalPhone}
            onChange={(e) => setNationalPhone(e.target.value)}
            placeholder="944 123 456"
            hint={t('shareholders.editDialog.phoneHint')}
          />

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-surface-2/50 px-3.5 py-2.5 text-xs/5">
            <span className="flex items-center gap-2 font-medium text-text-muted">
              <Calendar size={14} className="text-primary-text" aria-hidden="true" />
              {t('shareholders.columns.joinedAt')}
            </span>
            <span className="text-text-muted">
              <bdi dir="ltr" className="font-semibold tabular-nums text-heading">
                {shareholder.joinedAt}
              </bdi>
              {' · '}
              {t('shareholders.editDialog.joinedAtImmutable')}
            </span>
          </div>
        </div>

        {/* العمود الأيسر: ملاحظات (500 حرف) */}
        <div className="flex min-w-0 flex-col border-border md:border-s md:ps-6 [&_textarea]:min-h-44">
          <Textarea
            id="edit-shareholder-notes"
            label={t('shareholders.editDialog.notesLabel')}
            rows={8}
            maxLength={500}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
      </div>
    </DialogShell>
  );
}
