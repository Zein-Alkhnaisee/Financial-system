import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, DatePicker, TextField } from '@/ui';
import { MOCK_REQUESTS_TODAY } from '../mocks/adminRequests.mock.ts';
import { addDaysIso } from '../services/adminRequestsApi.ts';
import type { AdminRequestRecord } from '../types/adminRequests.types.ts';

/** لوحة تقليص مدة الإشعار داخل صفحة الطلب (04.02) */
export function ShortenGracePanel({
  request,
  loading,
  onSave,
}: {
  request: AdminRequestRecord;
  loading: boolean;
  onSave: (newDueDate: string, reason: string) => void;
}) {
  const { t } = useTranslation();
  const currentDue = request.dueDate ?? MOCK_REQUESTS_TODAY;
  const [newDueDate, setNewDueDate] = useState(MOCK_REQUESTS_TODAY);
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<{ date?: string; reason?: string }>({});

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const next: { date?: string; reason?: string } = {};
    if (!newDueDate || newDueDate >= currentDue) {
      next.date = t('adminRequests.shortenDialog.newDateError', { currentDue });
    }
    if (!reason.trim()) next.reason = t('adminRequests.shortenDialog.reasonError');
    setErrors(next);
    if (!next.date && !next.reason) onSave(newDueDate, reason.trim());
  };

  return (
    <form
      noValidate
      onSubmit={submit}
      className="flex flex-col gap-3 rounded-sm border border-warning/25 bg-warning-soft p-4"
    >
      <h2 className="m-0 text-base/6 font-semibold text-warning">
        {t('adminRequests.detailsPage.shortenTitle')}
      </h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <DatePicker
          id="shorten-panel-date"
          label={t('adminRequests.shortenDialog.newDateLabel')}
          value={newDueDate}
          min={MOCK_REQUESTS_TODAY}
          max={addDaysIso(currentDue, -1)}
          error={errors.date}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNewDueDate(e.target.value)}
          required
        />
        <TextField
          id="shorten-panel-reason"
          label={t('adminRequests.shortenDialog.reasonLabel')}
          maxLength={200}
          value={reason}
          error={errors.reason}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setReason(e.target.value)}
          required
        />
      </div>
      <Button type="submit" size="sm" loading={loading} className="w-fit">
        {t('adminRequests.shortenDialog.confirm')}
      </Button>
    </form>
  );
}
