import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Search } from 'lucide-react';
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
  /** عند التضمين داخل حقل هاتف موحّد: يزيل الحد الخارجي ويضع فاصلًا عموديًا أنيقًا */
  embedded?: boolean;
  className?: string;
}

/** قائمة اختيار دولة بالعلم والاسم ورمز الاتصال مع بحث سريع. تُستخدم في حقول الهاتف وأي مكان يحتاج دولة */
export function CountrySelect({
  value,
  onChange,
  countries = COUNTRIES,
  disabled = false,
  error = false,
  embedded = false,
  className,
}: CountrySelectProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? i18n.language ?? 'ar';
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [pos, setPos] = useState<CSSProperties>({});
  const buttonRef = useRef<HTMLButtonElement>(null);

  const selected = findByIso(value) ?? countries[0];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return countries;
    return countries.filter((c) => {
      const ar = countryName(c.iso, 'ar').toLowerCase();
      const en = countryName(c.iso, 'en').toLowerCase();
      return (
        ar.includes(q) ||
        en.includes(q) ||
        c.iso.toLowerCase().includes(q) ||
        c.dial.includes(q) ||
        c.dial.replace('+', '').includes(q)
      );
    });
  }, [countries, query]);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!rootRef.current?.contains(target) && !panelRef.current?.contains(target)) {
        setOpen(false);
        setQuery('');
      }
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
      const gap = 6;
      const panelW = 280;
      const maxH = 300;
      const below = window.innerHeight - rect.bottom - gap - 8;
      const above = rect.top - gap - 8;
      const up = below < Math.min(maxH, 180) && above > below;
      setPos({
        position: 'fixed',
        left: Math.max(8, Math.min(rect.left, window.innerWidth - panelW - 8)),
        width: panelW,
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
    setQuery('');
    setActive(Math.max(0, countries.findIndex((c) => c.iso === selected.iso)));
    setOpen(true);
  }

  function closeList() {
    setOpen(false);
    setQuery('');
  }

  function choose(c: CountryOption) {
    onChange(c.iso);
    closeList();
    buttonRef.current?.focus();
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
      setActive((i) => Math.min(Math.max(0, filtered.length - 1), i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filtered[active]) choose(filtered[active]);
    } else if (e.key === 'Escape' || e.key === 'Tab') {
      if (e.key === 'Escape') e.stopPropagation();
      closeList();
    }
  }

  return (
    <div ref={rootRef} className={cx('relative flex-none', embedded && 'flex self-stretch', className)} dir="ltr">
      <button
        ref={buttonRef}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        aria-label={`${t('phone.country')}: ${countryName(selected.iso, locale)} ${selected.dial}`}
        onClick={() => (open ? closeList() : openList())}
        onKeyDown={onKeyDown}
        className={cx(
          'inline-flex cursor-pointer items-center gap-2 text-sm/6 text-text transition-colors duration-(--duration-fast) disabled:cursor-not-allowed disabled:opacity-55',
          embedded
            ? 'h-full border-0 border-e border-border bg-surface-2/65 ps-3 pe-2.5 hover:bg-surface-2 focus-visible:outline-none'
            : cx(
                'h-10 rounded-sm border bg-surface ps-3 pe-2 hover:bg-surface-2',
                error ? 'border-danger' : open ? 'border-primary' : 'border-border-control',
              ),
        )}
      >
        <Flag iso={selected.iso} />
        <span className="font-semibold tabular-nums">{selected.dial}</span>
        <ChevronDown
          size={14}
          strokeWidth={2.2}
          aria-hidden="true"
          className={cx('text-text-muted transition-transform duration-200', open && 'rotate-180')}
        />
      </button>

      {open &&
        createPortal(
          <div
            ref={panelRef}
            dir={document.documentElement.dir || 'rtl'}
            style={pos}
            onKeyDown={onKeyDown}
            className="z-[60] flex flex-col overflow-hidden rounded-md border border-border bg-surface shadow-overlay animate-dropdown-in"
          >
            <div className="flex items-center gap-2 border-b border-border bg-surface-2/40 px-2.5 py-2">
              <Search size={14} strokeWidth={2} className="shrink-0 text-text-muted" aria-hidden="true" />
              <input
                ref={searchRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActive(0);
                }}
                placeholder={locale.startsWith('ar') ? 'ابحث عن دولة أو نداء (+963)…' : 'Search country or code…'}
                aria-label={t('phone.country')}
                className="w-full min-w-0 border-0 bg-transparent text-xs/5 text-text placeholder:text-text-muted focus:outline-none"
              />
            </div>

            <ul
              ref={listRef}
              id={listId}
              role="listbox"
              aria-label={t('phone.country')}
              className="m-0 flex flex-1 list-none flex-col overflow-y-auto p-1"
            >
              {filtered.length === 0 ? (
                <li className="px-3 py-4 text-center text-xs text-text-muted">
                  {locale.startsWith('ar') ? 'لا توجد دولة مطابقة' : 'No matching country'}
                </li>
              ) : (
                filtered.map((c, i) => {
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
                        'flex cursor-pointer items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-sm transition-colors duration-(--duration-fast)',
                        i === active ? 'bg-surface-2' : '',
                        isSelected ? 'font-semibold text-primary-text' : 'text-text',
                      )}
                    >
                      <Flag iso={c.iso} />
                      <span className="min-w-0 flex-1 truncate" dir="auto">
                        {countryName(c.iso, locale)}
                      </span>
                      <bdi dir="ltr" className="text-xs font-medium text-text-muted tabular-nums">
                        {c.dial}
                      </bdi>
                      <Check
                        size={14}
                        strokeWidth={2.4}
                        aria-hidden="true"
                        className={cx('shrink-0 text-primary-text', isSelected ? 'opacity-100' : 'opacity-0')}
                      />
                    </li>
                  );
                })
              )}
            </ul>
          </div>,
          document.body,
        )}
    </div>
  );
}
