import { createElement as h } from 'react';
import { Button } from '../Button/Button.tsx';
import { Amount } from '../Amount/Amount.tsx';
import { DIALOG, DIALOG_ACTIONS, DIALOG_BODY, DIALOG_TITLE, OVERLAY } from '../_styles.ts';


export function ConfirmDialog(props) {
  if (!props.open) return null;
  var tone = props.tone || 'primary';
  var titleId = (props.id || 'rl-dialog') + '-title';
  return h('div', { className: OVERLAY, onClick: function (e) { if (e.target === e.currentTarget && !props.loading && props.onCancel) props.onCancel(); } },
    h('div', { className: DIALOG + ' max-w-110', role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': titleId },
      h('h2', { id: titleId, className: DIALOG_TITLE }, props.title),
      props.children ? h('div', { className: DIALOG_BODY }, props.children) : null,
      props.amount != null ? h('div', { className: 'flex items-baseline justify-between gap-2 rounded-sm bg-surface-2 px-4 py-3' },
        h('span', { className: 'text-text-muted' }, props.amountLabel || 'المبلغ'),
        h(Amount, { value: props.amount, currency: props.currency, tone: props.amountTone || 'neutral', size: 'lg' })) : null,
      h('div', { className: DIALOG_ACTIONS },
        h(Button, { variant: tone === 'danger' ? 'danger' : 'primary', loading: props.loading, onClick: props.onConfirm }, props.confirmLabel || 'تأكيد'),
        h(Button, { variant: 'secondary', disabled: props.loading, onClick: props.onCancel }, props.cancelLabel || 'إلغاء'))));
}
