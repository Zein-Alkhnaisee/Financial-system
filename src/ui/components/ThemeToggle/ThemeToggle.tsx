import { useEffect, useState, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { Moon, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cx } from '../../lib/cx.ts';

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
  const { t } = useTranslation();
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

  const label = isDark ? t('theme.toLight') : t('theme.toDark');

  return (
    <button
      type="button"
      className={cx(
        'relative inline-flex size-9.5 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-border bg-surface-2 p-0 text-heading transition duration-200 hover:border-primary-text hover:bg-primary-soft active:scale-95',
        props.className,
      )}
      aria-label={label}
      aria-pressed={isDark}
      title={label}
      onClick={handleClick}
    >
      <span
        aria-hidden="true"
        className={cx(
          'absolute inset-0 inline-flex items-center justify-center text-capital transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]',
          isDark ? 'rotate-90 scale-50 opacity-0' : 'rotate-0 scale-100 opacity-100',
        )}
      >
        <Sun size={18} strokeWidth={2} />
      </span>
      <span
        aria-hidden="true"
        className={cx(
          'absolute inset-0 inline-flex items-center justify-center text-primary-text transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]',
          isDark ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-50 opacity-0',
        )}
      >
        <Moon size={18} strokeWidth={2} />
      </span>
    </button>
  );
}
