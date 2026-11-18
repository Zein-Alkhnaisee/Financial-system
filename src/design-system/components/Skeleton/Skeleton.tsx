import { createElement as h } from 'react';


export function Skeleton(props) {
  return h('span', {
    className: 'rl-skeleton', 'aria-hidden': 'true',
    style: { width: props.width || '100%', height: props.height || 14, borderRadius: props.radius || 'var(--radius-sm)' }
  });
}
