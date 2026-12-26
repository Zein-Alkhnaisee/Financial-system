import { useState, type ReactNode } from 'react';
import { useMutation } from '@tanstack/react-query';
import { ConfirmDialog, Textarea } from '@/ui';
import { isApiError } from '@/api';
import { PlatformAlert } from '@/features/platform';

/** نافذة إجراء يتطلب سببًا (3 إلى 500 حرف كما في الخادم). تُركَّب عند الفتح فقط فيبدأ السبب فارغًا */
export function ReasonDialog<T>({ id, title, subject, intro, label, placeholder, confirmLabel, cancelLabel = 'رجوع', danger, notice, action, onDone, onFailed, onClose }: {
  id: string;
  title: string;
  /** اسم الشركة المعنية */
  subject?: string;
  intro?: string;
  label: string;
  placeholder: string;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  notice: ReactNode;
  action: (reason: string) => Promise<T>;
  onDone: (result: T) => void;
  onFailed?: (error: Error) => void;
  onClose: () => void;
}) {
  const [reason, setReason] = useState('');
  const [touched, setTouched] = useState(false);
  const length = reason.trim().length;
  const valid = length >= 3 && length <= 500;
  const run = useMutation({ mutationFn: () => action(reason), onSuccess: onDone, onError: onFailed });
  const failure = isApiError(run.error) ? run.error.errors?.reason?.[0] ?? run.error.message : 'لم يُنفَّذ الإجراء. أعد المحاولة.';

  return (
    <ConfirmDialog
      open
      showClose
      id={id}
      className="rl-status-dialog"
      confirmClassName={`rl-confirm-wide ${danger ? 'rl-confirm-danger' : ''}`}
      title={title}
      confirmLabel={confirmLabel}
      cancelLabel={cancelLabel}
      confirmDisabled={!valid}
      loading={run.isPending}
      onConfirm={() => run.mutate()}
      onCancel={onClose}
    >
      <div className="flex flex-col gap-4.5 text-text">
        {subject && <strong className="text-[17px] text-heading">{subject}</strong>}
        {intro && <p className="m-0 text-sm text-text-muted">{intro}</p>}
        {notice}
        {run.isError && <PlatformAlert title="تعذر تنفيذ الإجراء">{failure}</PlatformAlert>}
        <Textarea
          id={`${id}-reason`}
          label={label}
          rows={3}
          placeholder={placeholder}
          value={reason}
          onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setReason(e.target.value)}
          onBlur={() => setTouched(true)}
          error={touched && !valid ? 'يرجى إدخال سبب واضح (من 3 إلى 500 حرف).' : undefined}
        />
      </div>
    </ConfirmDialog>
  );
}
