import { createElement as h } from 'react';
import { Amount } from '../Amount/Amount.tsx';


export function WalletCard(props) {
  return h('section', { className: 'rl-wallet', 'aria-label': props.title || 'المحفظة' },
    h('div', { className: 'rl-wallet-head' },
      h('h3', { className: 'rl-wallet-title' }, props.title || 'المحفظة'),
      props.updatedAt ? h('span', { className: 'rl-wallet-total' }, props.updatedAt) : null),
    h('div', { className: 'rl-wallet-parts' },
      h('div', { className: 'rl-wallet-part rl-wallet-capital' },
        h('span', { className: 'rl-wallet-label' }, 'رأس المال'),
        h(Amount, { value: props.capital, currency: props.currency, tone: 'capital', size: 'xl' }),
        props.capitalNote ? h('span', { className: 'rl-wallet-note' }, props.capitalNote) : null),
      h('div', { className: 'rl-wallet-part rl-wallet-profit' },
        h('span', { className: 'rl-wallet-label' }, 'الربح المتاح'),
        h(Amount, { value: props.profit, currency: props.currency, tone: 'profit', size: 'xl' }),
        props.profitNote ? h('span', { className: 'rl-wallet-note' }, props.profitNote) : null))
  );
}
