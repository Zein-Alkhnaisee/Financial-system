import { useState } from 'react';
import { FileText, RotateCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Amount, Button, Textarea } from '@/ui';
import { DialogShell } from '@/features/admin/admins/components/DialogShell';
import type { ShareholderPreviewRow } from '../types/profits.types.ts';

interface CustomNoteDialogProps {
  row: ShareholderPreviewRow;
  initialNote: string;
  generalNote: string;
  onSave: (note: string) => void;
  onUseGeneralNote: () => void;
  onClose: () => void;
}

/** نافذة «بيان خاص لـ ...» بنفس هوية نوافذ الدعوات (DialogShell) */
export function CustomNoteDialog({
  row,
  initialNote,
  generalNote,
  onSave,
  onUseGeneralNote,
  onClose,
}: CustomNoteDialogProps) {
  const { t } = useTranslation();
  const [value, setValue] = useState(initialNote);
  const { shareholder } = row;

  return (
    <DialogShell
      open
      icon={<FileText size={22} strokeWidth={2} />}
      title={t('profits.customNoteDialog.title', { name: shareholder.name })}
      description={t('profits.customNoteDialog.description')}
      onClose={onClose}
      onSubmit={() => onSave(value)}
      footer={
        <>
          <Button type="submit" variant="primary">
            {t('profits.customNoteDialog.saveNote')}
          </Button>
          <Button type="button" variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {/* بطاقة المساهم كما في نوافذ الدعوات */}
        <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface-2/60 p-3">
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

          <div className="flex shrink-0 flex-col items-end text-end">
            <Amount value={row.shareAmount} currency="USD" tone="profit" />
            <span className="text-[11px]/4 text-text-muted">{t('profits.step3.columns.share')}</span>
          </div>
        </div>

        <Textarea
          id="custom-profit-note-input"
          label={t('profits.customNoteDialog.fieldLabel')}
          rows={4}
          maxLength={200}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          hint={t('profits.customNoteDialog.maxLengthHint')}
        />

        <div className="flex flex-col gap-2 rounded-lg border border-dashed border-border bg-surface-2/40 p-3 text-xs/5">
          {generalNote && (
            <div>
              <span className="font-semibold text-text-muted">{t('profits.step3.generalNoteLabel')}: </span>
              <span className="text-text">{generalNote}</span>
            </div>
          )}
          <div className="flex justify-start">
            <button
              type="button"
              onClick={onUseGeneralNote}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xs border-0 bg-transparent p-0 text-xs/5 font-semibold text-primary-text hover:underline"
            >
              <RotateCcw size={13} aria-hidden="true" />
              {t('profits.customNoteDialog.useGeneralNote')}
            </button>
          </div>
        </div>
      </div>
    </DialogShell>
  );
}
