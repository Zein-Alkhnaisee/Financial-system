import { createElement as h } from 'react';
import { Button } from '../Button/Button.tsx';
import { Amount } from '../Amount/Amount.tsx';


export function ConfirmDialog(props) {
  if (!props.open) return null;
  var tone = props.tone || 'primary';
  var titleId = (props.id || 'rl-dialog') + '-title';
  return h('div', { className: 'rl-overlay', onClick: function (e) { if (e.target === e.currentTarget && !props.loading && props.onCancel) props.onCancel(); } },
    h('div', { className: 'rl-dialog', role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': titleId },
      h('h2', { id: titleId, className: 'rl-dialog-title' }, props.title),
      props.children ? h('div', { className: 'rl-dialog-body' }, props.children) : null,
      props.amount != null ? h('div', { className: 'rl-dialog-amount' },
        h('span', { className: 'rl-dialog-amount-label' }, props.amountLabel || 'المبلغ'),
        h(Amount, { value: props.amount, currency: props.currency, tone: props.amountTone || 'neutral', size: 'lg' })) : null,
      h('div', { className: 'rl-dialog-actions' },
        h(Button, { variant: tone === 'danger' ? 'danger' : 'primary', loading: props.loading, onClick: props.onConfirm }, props.confirmLabel || 'تأكيد'),
        h(Button, { variant: 'secondary', disabled: props.loading, onClick: props.onCancel }, props.cancelLabel || 'إلغاء'))));
}
