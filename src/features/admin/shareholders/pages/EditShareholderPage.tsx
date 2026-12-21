import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { shareholderDetailsPath } from '@/configs/paths';
import { PERM } from '@/configs/permissions';
import { useCan } from '@/hooks/useCan';
import { Alert, Button, COUNTRIES, PhoneInput, Textarea, TextField } from '@/ui';
import { ShareholderActionGuard, ShareholderPageState } from '../components/ShareholderPageState.tsx';
import { useShareholderDetails, useShareholderSubPage } from '../hooks/useShareholderPage.tsx';
import { DuplicateShareholderPhoneError, updateShareholder } from '../services/shareholdersApi.ts';
import type { ShareholderRecord } from '../types/shareholders.types.ts';

function splitPhone(raw: string): { dial: string; national: string } {
  const matched = [...COUNTRIES]
    .sort((a, b) => b.dial.length - a.dial.length)
    .find((c) => raw.startsWith(c.dial));
  return matched
    ? { dial: matched.dial, national: raw.slice(matched.dial.length).trim() }
    : { dial: '+963', national: raw };
}

/** تعديل بيانات المساهم (Figma 02.03) */
export function EditShareholderPage() {
  const { t } = useTranslation();
  const can = useCan();
  const { shareholderId, query, refresh } = useShareholderDetails();
  const shareholder = query.data?.shareholder ?? null;

  useShareholderSubPage(t('shareholders.profile.editTitle'), shareholderId, shareholder?.name);

  if (!can(PERM.shareholdersEdit) && !can(PERM.securityView)) {
    return (
      <ShareholderActionGuard
        title={t('shareholders.profile.guardTitle')}
        body={t('shareholders.profile.guardBody')}
      />
    );
  }

  return (
    <ShareholderPageState
      isLoading={query.isLoading}
      isError={query.isError}
      isMissing={!shareholder}
      onRetry={() => void query.refetch()}
    >
      {shareholder && <EditForm key={shareholder.id} shareholder={shareholder} refresh={refresh} />}
    </ShareholderPageState>
  );
}

function EditForm({
  shareholder,
  refresh,
}: {
  shareholder: ShareholderRecord;
  refresh: () => Promise<unknown>;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const initial = splitPhone(shareholder.phone);
  const [name, setName] = useState(shareholder.name);
  const [dial, setDial] = useState(initial.dial);
  const [national, setNational] = useState(initial.national);
  const [notes, setNotes] = useState(shareholder.notes ?? '');
  const [nameError, setNameError] = useState<string | undefined>();
  const [phoneError, setPhoneError] = useState<string | undefined>();

  const phoneChanged = dial !== initial.dial || national.trim() !== initial.national;
  const back = () => navigate(shareholderDetailsPath(shareholder.id));

  const mutation = useMutation({
    mutationFn: () =>
      updateShareholder(shareholder.id, {
        name: name.trim(),
        phone: phoneChanged ? `${dial} ${national.trim()}` : shareholder.phone,
        notes: notes.trim(),
      }),
    onSuccess: async () => {
      await refresh();
      back();
    },
    onError: (err) => {
      if (err instanceof DuplicateShareholderPhoneError) {
        setPhoneError(t('shareholders.addWizard.step1.phoneDuplicate', { name: err.existingName }));
      }
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const nameOk = name.trim().length >= 2;
    const digits = national.replace(/\D/g, '');
    const phoneOk = !phoneChanged || (digits.length >= 7 && digits.length <= 15);
    setNameError(nameOk ? undefined : t('shareholders.editDialog.nameError'));
    setPhoneError(phoneOk ? undefined : t('shareholders.addWizard.step1.phoneInvalid'));
    if (nameOk && phoneOk) mutation.mutate();
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="mx-auto flex w-full max-w-160 flex-col gap-4 rounded-md border border-border bg-surface p-4 shadow-card sm:p-6"
    >
      <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
        <TextField
          id="edit-sh-name"
          label={t('shareholders.editDialog.fullNameLabel')}
          value={name}
          error={nameError}
          onChange={(e: ChangeEvent<HTMLInputElement>) => {
            setName(e.target.value);
            setNameError(undefined);
          }}
        />
        <TextField
          id="edit-sh-joined"
          label={t('shareholders.profile.joinedReadOnly')}
          value={shareholder.joinedAt}
          dir="ltr"
          readOnly
          disabled
        />
      </div>

      <PhoneInput
        id="edit-sh-phone"
        label={t('shareholders.addWizard.step1.phoneLabel')}
        countryCode={dial}
        value={national}
        error={phoneError}
        onCountryChange={(e) => {
          setDial(e.target.value);
          setPhoneError(undefined);
        }}
        onChange={(e) => {
          setNational(e.target.value);
          setPhoneError(undefined);
        }}
      />

      {phoneChanged && (
        <Alert tone="warning" title={t('shareholders.profile.phoneWarningTitle')}>
          {t('shareholders.profile.phoneWarningBody')}
        </Alert>
      )}

      <Textarea
        id="edit-sh-notes"
        label={t('shareholders.profile.adminNotes')}
        rows={4}
        maxLength={500}
        value={notes}
        onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setNotes(e.target.value)}
      />

      {mutation.isError && !(mutation.error instanceof DuplicateShareholderPhoneError) && (
        <Alert tone="danger">{t('shareholders.profile.saveError')}</Alert>
      )}

      <div className="flex flex-wrap items-center gap-2.5 border-t border-border pt-4">
        <Button type="submit" variant="primary" loading={mutation.isPending}>
          {t('shareholders.editDialog.saveChanges')}
        </Button>
        <Button type="button" variant="secondary" disabled={mutation.isPending} onClick={back}>
          {t('common.cancel')}
        </Button>
      </div>
    </form>
  );
}
