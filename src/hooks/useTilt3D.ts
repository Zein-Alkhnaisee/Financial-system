import { useCallback } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';

export interface Tilt3DOptions {
  /** أقصى زاوية ميلان بالدرجات (القيمة الافتراضية 4.5 لمظهر مالي هادئ) */
  maxTilt?: number;
  /** شدة اللمعة الضوئية (0 لإلغائها) */
  glareOpacity?: number;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return true;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Hook خفيف لتأثير الميلان ثلاثي الأبعاد (3D Tilt + Glare) بدون أي إعادة تصيير في React.
 * يحدّث متغيرات CSS مباشرة على العنصر عبر currentTarget، ويتوقف تلقائيًا على شاشات اللمس ومع prefers-reduced-motion.
 */
export function useTilt3D<T extends HTMLElement = HTMLElement>({
  maxTilt = 4.5,
  glareOpacity = 0.12,
}: Tilt3DOptions = {}) {
  const onPointerMove = useCallback(
    (e: ReactPointerEvent<T>) => {
      if (e.pointerType !== 'mouse' || prefersReducedMotion()) return;
      const el = e.currentTarget;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      const rx = (0.5 - py) * (maxTilt * 2);
      const ry = (px - 0.5) * (maxTilt * 2);

      el.style.setProperty('--tilt-rx', `${rx.toFixed(2)}deg`);
      el.style.setProperty('--tilt-ry', `${ry.toFixed(2)}deg`);
      el.style.setProperty('--glare-x', `${(px * 100).toFixed(1)}%`);
      el.style.setProperty('--glare-y', `${(py * 100).toFixed(1)}%`);
      el.style.setProperty('--glare-o', String(glareOpacity));
    },
    [maxTilt, glareOpacity],
  );

  const onPointerLeave = useCallback((e: ReactPointerEvent<T>) => {
    const el = e.currentTarget;
    el.style.setProperty('--tilt-rx', '0deg');
    el.style.setProperty('--tilt-ry', '0deg');
    el.style.setProperty('--glare-o', '0');
  }, []);

  return { onPointerMove, onPointerLeave };
}
