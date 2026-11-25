import { useState, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, SearchInput } from '@/ui';
import { useShareholderSearch } from '../hooks/useStatements.ts';
import type { StatementShareholder } from '../types/statements.types.ts';

interface ShareholderPickerProps {
  selected: StatementShareholder | null;
  onSelect: (shareholder: StatementShareholder) => void;
  onClear: () => void;
}

const LISTBOX_ID = 'statement-shareholder-listbox';

export function ShareholderPicker({ selected, onSelect, onClear }: ShareholderPickerProps) {
  const { t } = useTranslation();
  const [term, setTerm] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const { results, isPending, isError } = useShareholderSearch(term);

  if (selected) {
    return (
      <div className="flex flex-wrap items-center gap-3 rounded-sm bg-surface-2 px-3 py-3">
        <span
          aria-hidden="true"
          className="inline-flex size-9 flex-none items-center justify-center rounded-full bg-primary-soft font-semibold text-primary-text"
        >
          {selected.name.charAt(0)}
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="font-semibold text-heading">{selected.name}</span>
          <span className="text-xs/5 text-text-muted">
            {t('statements.shareholder.accountNumber')} <bdi dir="ltr">{selected.accountNumber}</bdi> ·{' '}
            <bdi dir="ltr">{selected.phone}</bdi>
          </span>
        </div>
        <Button variant="ghost" size="sm" onClick={onClear}>
          {t('statements.shareholder.change')}
        </Button>
      </div>
    );
  }

  const showList = open && term.trim().length > 0;

  const choose = (shareholder: StatementShareholder) => {
    setTerm('');
    setOpen(false);
    setActive(0);
    onSelect(shareholder);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') setOpen(false);
    if (!showList || results.length === 0) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActive((i) => Math.min(i + 1, results.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      choose(results[Math.min(active, results.length - 1)]);
    }
  };

  return (
    <div
      className="relative [&>div]:max-w-none"
      role="combobox"
      aria-haspopup="listbox"
      aria-expanded={showList}
      aria-owns={LISTBOX_ID}
      onFocus={() => setOpen(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
      onKeyDown={onKeyDown}
    >
      <SearchInput
        id="statement-shareholder-search"
        label={t('statements.shareholder.searchLabel')}
        placeholder={t('statements.shareholder.searchPlaceholder')}
        value={term}
        onChange={(e) => {
          setTerm(e.target.value);
          setOpen(true);
          setActive(0);
        }}
      />
      {showList && (
        <ul
          id={LISTBOX_ID}
          role="listbox"
          aria-label={t('statements.shareholder.searchLabel')}
          className="absolute inset-x-0 top-full z-(--z-dropdown) mt-1 m-0 max-h-64 list-none overflow-auto rounded-sm border border-border bg-surface p-0 shadow-overlay"
        >
          {results.map((s, i) => (
            <li
              key={s.id}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setActive(i)}
              onClick={() => choose(s)}
              className={`flex cursor-pointer items-center justify-between gap-3 border-b border-border px-3 py-2.5 last:border-b-0 ${
                i === active ? 'bg-primary-soft' : ''
              }`}
            >
              <span className="flex min-w-0 flex-col">
                <span className="font-medium text-heading">{s.name}</span>
                <bdi dir="ltr" className="w-fit text-xs text-text-muted">
                  {s.phone}
                </bdi>
              </span>
              <bdi dir="ltr" className="text-xs text-text-muted tabular-nums">
                {s.accountNumber}
              </bdi>
            </li>
          ))}
          {results.length === 0 && (
            <li role="presentation" className="px-3 py-3 text-sm text-text-muted">
              {isError
                ? t('statements.shareholder.searchError')
                : isPending
                  ? t('statements.shareholder.searching')
                  : t('statements.shareholder.noResults')}
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
