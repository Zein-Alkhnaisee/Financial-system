import { createElement as h } from 'react';
import { X } from 'lucide-react';
import { Button } from '../Button/Button.tsx';
import { Amount } from '../Amount/Amount.tsx';
import { DIALOG, DIALOG_ACTIONS, DIALOG_BODY, DIALOG_TITLE, OVERLAY } from '../_styles.ts';


export function ConfirmDialog(props) {
  if (!props.open) return null;
  var tone = props.tone || 'primary';
  var titleId = (props.id || 'rl-dialog') + '-title';
  // مع أيقونة: محتوى متوسّط، وزر الإلغاء أولًا بعرض متساوٍ (01.16)
  var centered = !!props.icon;
  var confirm = h(Button, { variant: tone === 'danger' ? 'danger' : 'primary', className: centered ? (tone === 'danger' ? 'flex-1 justify-center border-danger! bg-danger! text-white!' : 'flex-1 justify-center') : props.confirmClassName, loading: props.loading, disabled: props.confirmDisabled, onClick: props.onConfirm }, props.confirmLabel || 'تأكيد');
  var cancel = h(Button, { variant: 'secondary', className: centered ? 'flex-1 justify-center' : undefined, disabled: props.loading, onClick: props.onCancel }, props.cancelLabel || 'إلغاء');
  return h('div', { className: OVERLAY, onClick: function (e) { if (e.target === e.currentTarget && !props.loading && props.onCancel) props.onCancel(); } },
    h('div', { className: DIALOG + (centered ? ' max-w-96 items-center text-center' : ' max-w-110') + (props.className ? ' ' + props.className : ''), role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': titleId },
      centered ? h('span', { className: 'inline-flex size-12 flex-none items-center justify-center rounded-full bg-danger-soft text-danger', 'aria-hidden': 'true' }, props.icon) : null,
      props.showClose
        ? h('div', { className: 'flex items-center justify-between gap-3' },
          h('h2', { id: titleId, className: DIALOG_TITLE }, props.title),
          h('button', { type: 'button', 'aria-label': 'إغلاق', 'data-dialog-close': '', className: 'inline-flex size-8 flex-none cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-text-muted hover:bg-surface-2', disabled: props.loading, onClick: props.onCancel }, h(X, { size: 18, 'aria-hidden': true })))
        : h('h2', { id: titleId, className: DIALOG_TITLE }, props.title),
      props.children ? h('div', { className: DIALOG_BODY }, props.children) : null,
      props.amount != null ? h('div', { className: 'flex items-baseline justify-between gap-2 rounded-sm bg-surface-2 px-4 py-3' },
        h('span', { className: 'text-text-muted' }, props.amountLabel || 'المبلغ'),
        h(Amount, { value: props.amount, currency: props.currency, tone: props.amountTone || 'neutral', size: 'lg' })) : null,
      centered
        ? h('div', { className: 'flex w-full gap-3' }, cancel, confirm)
        : h('div', { className: DIALOG_ACTIONS }, confirm, props.hideCancel ? null : cancel)));
}
