import { createElement as h } from 'react';
import { Alert } from '../Alert/Alert.tsx';
import { Button } from '../Button/Button.tsx';


export function FormDialog(props) {
  if (!props.open) return null;
  var titleId = (props.id || 'rl-form-dialog') + '-title';
  return h('div', { className: 'rl-overlay', onClick: function (e) { if (e.target === e.currentTarget && !props.loading && props.onCancel) props.onCancel(); } },
    h('form', {
      className: 'rl-dialog rl-form-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': titleId, noValidate: true,
      onSubmit: function (e) { e.preventDefault(); if (!props.loading && props.onSubmit) props.onSubmit(e); }
    },
      h('h2', { id: titleId, className: 'rl-dialog-title' }, props.title),
      props.description ? h('p', { className: 'rl-dialog-body', style: { margin: 0 } }, props.description) : null,
      props.error ? h(Alert, { tone: 'danger' }, props.error) : null,
      h('div', { className: 'rl-form-fields' }, props.children),
      h('div', { className: 'rl-dialog-actions' },
        h(Button, { type: 'submit', variant: 'primary', loading: props.loading }, props.submitLabel || 'حفظ'),
        h(Button, { variant: 'secondary', disabled: props.loading, onClick: props.onCancel }, props.cancelLabel || 'إلغاء'))));
}
