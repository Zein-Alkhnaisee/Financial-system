import { createElement as h } from 'react';
import { Alert } from '../Alert/Alert.tsx';
import { Button } from '../Button/Button.tsx';
import { DIALOG, DIALOG_ACTIONS, DIALOG_BODY, DIALOG_TITLE, OVERLAY } from '../_styles.ts';


export function FormDialog(props) {
  if (!props.open) return null;
  var titleId = (props.id || 'rl-form-dialog') + '-title';
  return h('div', { className: OVERLAY, onClick: function (e) { if (e.target === e.currentTarget && !props.loading && props.onCancel) props.onCancel(); } },
    h('form', {
      className: DIALOG + ' max-w-130', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': titleId, noValidate: true,
      onSubmit: function (e) { e.preventDefault(); if (!props.loading && props.onSubmit) props.onSubmit(e); }
    },
      h('h2', { id: titleId, className: DIALOG_TITLE }, props.title),
      props.description ? h('p', { className: DIALOG_BODY + ' m-0' }, props.description) : null,
      props.error ? h(Alert, { tone: 'danger' }, props.error) : null,
      h('div', { className: 'flex flex-col gap-4' }, props.children),
      h('div', { className: DIALOG_ACTIONS },
        h(Button, { type: 'submit', variant: 'primary', loading: props.loading }, props.submitLabel || 'حفظ'),
        h(Button, { variant: 'secondary', disabled: props.loading, onClick: props.onCancel }, props.cancelLabel || 'إلغاء'))));
}
