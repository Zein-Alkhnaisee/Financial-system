import { cx } from '../lib/cx.ts';

/** فئات Tailwind المشتركة بين مكوّنات الحقول والنوافذ والرأس. الألوان والمسافات كلها من توكنات الديزاين سيستم. */
export const FIELD = 'flex min-w-0 flex-col gap-1';
export const FIELD_LABEL = 'text-sm/5 font-medium text-text';
export const FIELD_SINGLE = 'h-10 w-full';
export const CHECK_DESC = 'block text-xs/4.5 font-normal text-text-muted';

export function fieldHint(error?: unknown): string {
  return cx('text-xs/4.5', error ? 'text-danger' : 'text-text-muted');
}

export function fieldInput(error?: unknown, ...extra: Array<string | false | null | undefined>): string {
  return cx(
    'rounded-sm border bg-surface px-3 text-base/6 text-text transition-[border-color,box-shadow,background-color] duration-(--duration-fast) focus:outline-none [&[dir=ltr]]:text-left',
    error
      ? 'border-danger focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--danger)_16%,transparent)]'
      : 'border-border-control/80 hover:border-primary/60 focus:border-primary focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--primary)_16%,transparent)]',
    ...extra,
  );
}

/** سهم القائمة المنسدلة: يتبدّل مكانه حسب الاتجاه (RTL افتراضيًا) */
export const SELECT_ARROW =
  'appearance-none pe-8 bg-[linear-gradient(45deg,transparent_50%,var(--text-muted)_50%),linear-gradient(135deg,var(--text-muted)_50%,transparent_50%)] bg-[size:5px_5px] bg-no-repeat bg-[position:left_14px_center,left_19px_center] ltr:bg-[position:right_19px_center,right_14px_center]';

export const OVERLAY = 'fixed inset-0 z-(--z-overlay) flex items-center justify-center bg-scrim p-3 backdrop-blur-[2px] animate-backdrop-in sm:p-4';
export const DIALOG = 'box-border flex max-h-[calc(100dvh-1.5rem)] w-full flex-col gap-4 overflow-y-auto rounded-md border border-border bg-surface p-4 text-text shadow-overlay animate-dialog-in sm:max-h-[calc(100dvh-2rem)] sm:p-6';
export const DIALOG_TITLE = 'm-0 text-lg/7 font-semibold text-heading';
export const DIALOG_BODY = 'text-text-muted';
export const DIALOG_ACTIONS = 'flex flex-wrap gap-2';

export const USER_AVATAR = 'inline-flex size-8 items-center justify-center rounded-full bg-primary-soft font-semibold text-primary-text';
export const USER_TEXT = 'flex flex-col leading-4.5';
export const USER_NAME = 'text-[13px] font-semibold text-text';
export const USER_ROLE = 'text-[12px] text-text-muted';
