import { useEffect, useState, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { Moon, Sun } from 'lucide-react';
import { cx } from '../../utils.ts';

type ThemeValue = 'light' | 'dark' | 'system';

interface ThemeToggleProps {
  value?: ThemeValue;
  defaultValue?: ThemeValue;
  onChange?: (next: 'light' | 'dark') => void;
  className?: string;
}

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => { ready: Promise<void> };
};

function getSystemDark(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function ThemeToggle(props: ThemeToggleProps) {
  const [internal, setInternal] = useState<ThemeValue>(props.defaultValue || 'system');
  const [systemDark, setSystemDark] = useState<boolean>(getSystemDark);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const value = props.value ?? internal;
  const isDark = value === 'dark' || (value === 'system' && systemDark);
  const nextTheme: 'light' | 'dark' = isDark ? 'light' : 'dark';

  function applyTheme(next: 'light' | 'dark') {
    if (!props.value) setInternal(next);
    document.documentElement.setAttribute('data-theme', next);
    props.onChange?.(next);
  }

  function handleClick(e: MouseEvent<HTMLButtonElement>) {
    const doc = document as ViewTransitionDocument;
    if (!doc.startViewTransition || prefersReducedMotion()) {
      applyTheme(nextTheme);
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );

    const transition = doc.startViewTransition(() => {
      flushSync(() => {
        applyTheme(nextTheme);
      });
    });

    transition.ready
      .then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${endRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 850,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)',
          },
        );
      })
      .catch(() => {
        /* انتقال العرض غير مكتمل؛ الوضع طُبّق بالفعل */
      });
  }

  const label = isDark ? 'التبديل إلى الوضع الفاتح' : 'التبديل إلى الوضع الداكن';

  return (
    <button
      type="button"
      className={cx('rl-theme-btn', isDark && 'rl-theme-btn-dark', props.className)}
      aria-label={label}
      aria-pressed={isDark}
      title={label}
      onClick={handleClick}
    >
      <span className="rl-theme-icon rl-theme-sun" aria-hidden="true">
        <Sun size={18} strokeWidth={2} />
      </span>
      <span className="rl-theme-icon rl-theme-moon" aria-hidden="true">
        <Moon size={18} strokeWidth={2} />
      </span>
    </button>
  );
}
