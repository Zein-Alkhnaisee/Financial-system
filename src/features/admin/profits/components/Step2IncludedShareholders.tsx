import { useMemo, useState, type ChangeEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Amount, Button, SearchInput } from '@/ui';
import { env } from '@/configs/env';
import type {
  ActiveShareholderCapital,
  PreviousDistributionMeta,
  ProfitDistributionDraft,
} from '../types/profits.types.ts';
import { centsToAmountString, computeShareholderCapitalCents } from '../utils/profitMath.ts';
import { RadioOptionCard } from './RadioOptionCard.tsx';

interface Step2IncludedShareholdersProps {
  draft: ProfitDistributionDraft;
  previousMeta: PreviousDistributionMeta;
  shareholders: ActiveShareholderCapital[];
  onChange: (patch: Partial<ProfitDistributionDraft>) => void;
  onBack: () => void;
  onNext: () => void;
}

export function Step2IncludedShareholders({
  draft,
  previousMeta,
  shareholders,
  onChange,
  onBack,
  onNext,
}: Step2IncludedShareholdersProps) {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [attempted, setAttempted] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return shareholders;
    return shareholders.filter(
      (sh) => sh.name.toLowerCase().includes(q) || sh.accountNumber.toLowerCase().includes(q),
    );
  }, [shareholders, search]);

  const isSelectedScope = draft.scope === 'selected';
  const selected = new Set(draft.selectedShareholderIds);
  const allFilteredSelected = filtered.length > 0 && filtered.every((sh) => selected.has(sh.id));
  const noneSelected = isSelectedScope && selected.size === 0;

  const setSelected = (next: Set<string>) => onChange({ selectedShareholderIds: [...next] });

  const toggle = (id: string) => {
    const next = new Set(selected);
    if (!next.delete(id)) next.add(id);
    setSelected(next);
  };

  const toggleAll = () => {
    const next = new Set(selected);
    for (const sh of filtered) {
      if (allFilteredSelected) next.delete(sh.id);
      else next.add(sh.id);
    }
    setSelected(next);
  };

  const handleNext = () => {
    setAttempted(true);
    if (!noneSelected) onNext();
  };

  return (
    <section className="flex flex-col gap-5 rounded-md border border-border bg-surface p-4 shadow-card sm:p-6">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <RadioOptionCard
          name="profit-scope"
          value="all_active"
          checked={!isSelectedScope}
          title={t('profits.step2.allActiveTitle')}
          description={t('profits.step2.allActiveDesc', {
            count: previousMeta.activeShareholdersCount,
          })}
          onSelect={() => onChange({ scope: 'all_active' })}
        />
        <RadioOptionCard
          name="profit-scope"
          value="selected"
          checked={isSelectedScope}
          title={t('profits.step2.selectedTitle')}
          description={t('profits.step2.selectedDesc')}
          onSelect={() => onChange({ scope: 'selected' })}
        />
      </div>

      {isSelectedScope && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="w-full sm:max-w-sm [&_[data-rl-field]]:w-full">
              <SearchInput
                id="profit-shareholders-search"
                label={t('profits.step2.searchPlaceholder')}
                placeholder={t('profits.step2.searchPlaceholder')}
                value={search}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-primary-soft px-3 py-1 text-xs/5 font-medium text-primary-text">
                {t('profits.step2.selectedChip', { total: selected.size })}
              </span>
              {env.useMocks && (
                <button
                  type="button"
                  onClick={() => {
                    setSelected(new Set());
                    setAttempted(true);
                  }}
                  className="cursor-pointer rounded-full border-0 bg-danger-soft px-3 py-1 text-xs/5 font-medium text-danger"
                >
                  {t('profits.step2.emptyPreview')}
                </button>
              )}
            </div>
          </div>

          <div className="overflow-hidden rounded-md border border-border">
            <table className="w-full border-collapse text-sm/5">
              <thead>
                <tr className="bg-surface-2 text-xs/5 text-text-muted">
                  <th className="w-12 py-3 ps-4 text-start">
                    <input
                      type="checkbox"
                      checked={allFilteredSelected}
                      onChange={toggleAll}
                      aria-label={t('profits.step2.selectAll')}
                      className="block size-4.5 cursor-pointer accent-primary"
                    />
                  </th>
                  <th className="px-3 py-3 text-start font-medium">{t('profits.step3.columns.shareholder')}</th>
                  <th className="px-3 py-3 text-start font-medium">{t('profits.step2.columnCapital')}</th>
                  <th className="hidden px-3 py-3 text-start font-medium min-[640px]:table-cell">{t('profits.step2.columnStatus')}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((sh) => {
                  const checked = selected.has(sh.id);
                  return (
                    <tr
                      key={sh.id}
                      onClick={() => toggle(sh.id)}
                      className={`cursor-pointer border-t border-border transition-colors ${checked ? 'bg-primary-soft/70' : 'hover:bg-surface-2'}`}
                    >
                      <td className="py-3.5 ps-4">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggle(sh.id)}
                          onClick={(e) => e.stopPropagation()}
                          aria-label={sh.name}
                          className="block size-4.5 cursor-pointer accent-primary"
                        />
                      </td>
                      <td className="px-3 py-3.5">
                        <div className="flex items-center gap-3">
                          <span
                            aria-hidden="true"
                            className={`hidden size-10 shrink-0 items-center justify-center rounded-full text-sm/5 font-semibold min-[480px]:inline-flex ${checked ? 'bg-primary text-on-primary' : 'bg-primary-soft text-primary-text'}`}
                          >
                            {sh.name.charAt(0)}
                          </span>
                          <span className="flex min-w-0 flex-col">
                            <span className="font-semibold text-heading">{sh.name}</span>
                            <bdi dir="ltr" className="self-start text-xs/4.5 text-text-muted tabular-nums">{sh.accountNumber}</bdi>
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-3.5">
                        <div className="flex flex-col items-start gap-0.5">
                          <Amount
                            value={centsToAmountString(computeShareholderCapitalCents(sh, draft.exchangeRates))}
                            currency="USD"
                            tone="capital"
                            className="font-semibold"
                          />
                          {sh.balances.some((b) => b.currency !== 'USD') && (
                            <span className="flex flex-wrap gap-x-2 text-text-muted">
                              {sh.balances.map((b) => (
                                <Amount
                                  key={b.currency}
                                  value={b.amount}
                                  currency={b.currency === 'GOLD' ? t('profits.units.goldGram') : b.currency}
                                  className="text-[11px]!"
                                />
                              ))}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="hidden px-3 py-3.5 min-[640px]:table-cell">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-success-soft px-2.5 py-1 text-xs/4.5 font-medium text-success">
                          <span aria-hidden="true" className="size-1.5 rounded-full bg-success" />
                          {t('profits.step2.eligible')}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {attempted && noneSelected && (
            <p role="alert" className="m-0 text-xs/5 text-danger">
              {t('profits.step2.emptyError')}
            </p>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
        <Button variant="secondary" onClick={onBack}>
          {t('profits.actions.previous')}
        </Button>
        <Button variant="primary" onClick={handleNext}>
          {t('profits.step2.nextPreview')}
        </Button>
      </div>
    </section>
  );
}
