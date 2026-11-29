import { createElement as h } from 'react';
import { cx } from '../../lib/cx.ts';


// width / height / radius قيم ديناميكية من الخصائص، فتبقى inline
export function Skeleton(props) {
  return h('span', {
    className: cx('block animate-skeleton rl-skeleton-shimmer bg-surface-2 motion-reduce:animate-none', !props.radius && 'rounded-sm'), 'aria-hidden': 'true',
    style: { width: props.width || '100%', height: props.height || 14, borderRadius: props.radius }
  });
}
