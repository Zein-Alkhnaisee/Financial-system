import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { shareholderDetailsPath } from '@/configs/paths';
import { PERM } from '@/configs/permissions';
import { useCan } from '@/hooks/useCan';
import { Alert, Button, Textarea, TextField } from '@/ui';
import { ShareholderActionGuard, ShareholderPageState } from '../components/ShareholderPageState.tsx';
import { useShareholderDetails, useShareholderSubPage } from '../hooks/useShareholderPage.tsx';
import { updateShareholder } from '../services/shareholdersApi.ts';
import type { ShareholderRecord } from '../types/shareholders.types.ts';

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
  const [name, setName] = useState(shareholder.name);
  const [notes, setNotes] = useState(shareholder.notes ?? '');
  const [nameError, setNameError] = useState<string | undefined>();

  const back = () => navigate(shareholderDetailsPath(shareholder.id));

  const mutation = useMutation({
    mutationFn: () =>
      updateShareholder(shareholder.id, {
        name: name.trim(),
        notes: notes.trim(),
      }),
    onSuccess: async () => {
      await refresh();
      back();
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const nameOk = name.trim().length >= 2;
    setNameError(nameOk ? undefined : t('shareholders.editDialog.nameError'));
    if (nameOk) mutation.mutate();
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

      <TextField id="edit-sh-phone" label={t('shareholders.profile.phoneReadOnly')} value={shareholder.phone} dir="ltr" readOnly disabled />
      {/* رقم الهوية المركزية مشترك بين شركات المساهم، فلا يُعدّل مع بيانات العضوية */}
      <Alert tone="warning" title={t('shareholders.profile.phoneWarningTitle')}>
        {t('shareholders.profile.phoneWarningBody')}
      </Alert>

      <Textarea
        id="edit-sh-notes"
        label={t('shareholders.profile.adminNotes')}
        rows={4}
        maxLength={500}
        value={notes}
        onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setNotes(e.target.value)}
      />

      {mutation.isError && (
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
