import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cx } from '../../lib/cx.ts';
import { COUNTRIES, countryName, findByIso, type CountryOption } from './countries.ts';
import { Flag } from './Flag.tsx';

export interface CountrySelectProps {
  /** رمز ISO للدولة المختارة، مثل SY */
  value: string;
  onChange: (iso: string) => void;
  countries?: readonly CountryOption[];
  disabled?: boolean;
  error?: boolean;
  className?: string;
}

/** قائمة اختيار دولة بالعلم والاسم ورمز الاتصال. تُستخدم في حقول الهاتف وأي مكان يحتاج دولة */
export function CountrySelect({ value, onChange, countries = COUNTRIES, disabled = false, error = false, className }: CountrySelectProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language ?? 'ar';
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [pos, setPos] = useState<CSSProperties>({});
  const buttonRef = useRef<HTMLButtonElement>(null);

  const selected = findByIso(value) ?? countries[0];

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!rootRef.current?.contains(target) && !listRef.current?.contains(target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  /** القائمة تُرسم في body بموضع ثابت لتظهر فوق النوافذ ولا يقصّها التمرير؛ تفتح للأعلى إن لم تكفِ المساحة */
  useLayoutEffect(() => {
    if (!open) return undefined;
    const place = () => {
      const rect = buttonRef.current?.getBoundingClientRect();
      if (!rect) return;
      const gap = 4;
      const maxH = 256;
      const below = window.innerHeight - rect.bottom - gap - 8;
      const above = rect.top - gap - 8;
      const up = below < Math.min(maxH, 160) && above > below;
      setPos({
        position: 'fixed',
        left: Math.min(rect.left, window.innerWidth - 256 - 8),
        width: 256,
        maxHeight: Math.min(maxH, up ? above : below),
        ...(up ? { bottom: window.innerHeight - rect.top + gap } : { top: rect.bottom + gap }),
      });
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView?.({ block: 'nearest' });
  }, [open, active]);

  function openList() {
    setActive(Math.max(0, countries.findIndex((c) => c.iso === selected.iso)));
    setOpen(true);
  }

  function choose(c: CountryOption) {
    onChange(c.iso);
    setOpen(false);
  }

  function onKeyDown(e: KeyboardEvent) {
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openList();
      }
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => Math.min(countries.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      choose(countries[active]);
    } else if (e.key === 'Escape' || e.key === 'Tab') {
      if (e.key === 'Escape') e.stopPropagation();
      setOpen(false);
    }
  }

  return (
    <div ref={rootRef} className={cx('relative flex-none', className)} dir="ltr">
      <button
        ref={buttonRef}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        aria-label={`${t('phone.country')}: ${countryName(selected.iso, locale)} ${selected.dial}`}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onKeyDown}
        className={cx(
          'inline-flex h-10 cursor-pointer items-center gap-2 rounded-sm border bg-surface ps-3 pe-2 text-sm/6 text-text transition-colors duration-150 hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-55',
          error ? 'border-danger' : open ? 'border-primary' : 'border-border-control',
        )}
      >
        <Flag iso={selected.iso} />
        <span className="font-medium tabular-nums">{selected.dial}</span>
        <ChevronDown size={14} strokeWidth={2.2} aria-hidden="true" className={cx('text-text-muted transition-transform duration-200', open && 'rotate-180')} />
      </button>

      {open &&
        createPortal(
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label={t('phone.country')}
          dir={document.documentElement.dir || 'rtl'}
          style={pos}
          onKeyDown={onKeyDown}
          className="z-[60] overflow-y-auto rounded-md border border-border bg-surface p-1 shadow-overlay"
        >
          {countries.map((c, i) => {
            const isSelected = c.iso === selected.iso;
            return (
              <li
                key={c.iso}
                id={`${listId}-${i}`}
                data-index={i}
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(c)}
                className={cx(
                  'flex cursor-pointer items-center gap-2.5 rounded-sm px-2.5 py-2 text-sm',
                  i === active ? 'bg-surface-2' : '',
                  isSelected ? 'font-semibold text-primary-text' : 'text-text',
                )}
              >
                <Flag iso={c.iso} />
                <span className="min-w-0 flex-1 truncate" dir="auto">
                  {countryName(c.iso, locale)}
                </span>
                <span className="text-xs text-text-muted tabular-nums">{c.dial}</span>
                <Check size={14} strokeWidth={2.4} aria-hidden="true" className={cx('shrink-0', isSelected ? 'opacity-100' : 'opacity-0')} />
              </li>
            );
          })}
        </ul>,
          document.body,
        )}
    </div>
  );
}
