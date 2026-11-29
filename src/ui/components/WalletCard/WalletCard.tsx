import { createElement as h } from 'react';
import { useTilt3D } from '../../../hooks/useTilt3D.ts';
import { Amount } from '../Amount/Amount.tsx';


var PART = 'flex min-w-0 flex-col gap-1 rounded-sm p-4 transition-transform duration-(--duration-base) hover:-translate-y-0.5';
var NOTE = 'text-xs/4.5 text-text-muted';
export function WalletCard(props) {
  var tiltProps = useTilt3D({ maxTilt: 3.5, glareOpacity: 0.1 });
  return h('section', Object.assign({ className: 'rl-tilt-3d flex max-w-140 flex-col gap-4 rounded-md border border-border bg-surface p-6 shadow-card hover:border-primary/25 hover:shadow-card-hover', 'aria-label': props.title || 'المحفظة' }, tiltProps),
    h('div', { className: 'flex flex-wrap items-baseline justify-between gap-2' },
      h('h3', { className: 'm-0 text-lg/7 font-semibold text-heading' }, props.title || 'المحفظة'),
      props.updatedAt ? h('span', { className: 'text-xs/5.5 text-text-muted' }, props.updatedAt) : null),
    h('div', { className: 'grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4' },
      h('div', { className: PART + ' bg-capital-soft' },
        h('span', { className: 'text-sm/5.5 font-medium text-capital' }, 'رأس المال'),
        h(Amount, { value: props.capital, currency: props.currency, tone: 'capital', size: 'xl' }),
        props.capitalNote ? h('span', { className: NOTE }, props.capitalNote) : null),
      h('div', { className: PART + ' bg-success-soft' },
        h('span', { className: 'text-sm/5.5 font-medium text-success' }, 'الربح المتاح'),
        h(Amount, { value: props.profit, currency: props.currency, tone: 'profit', size: 'xl' }),
        props.profitNote ? h('span', { className: NOTE }, props.profitNote) : null))
  );
}
