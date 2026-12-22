import { useMemo, useState, type ChangeEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Amount, Button, SearchInput, TextField } from '@/ui';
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
  const reasonMissing = isSelectedScope && !draft.selectionReason.trim();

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
    if (!noneSelected && !reasonMissing) onNext();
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
          <TextField
            id="profit-selection-reason"
            label={t('profits.step2.reasonLabel')}
            required
            maxLength={200}
            value={draft.selectionReason}
            error={attempted && reasonMissing ? t('profits.step2.reasonRequired') : undefined}
            onChange={(e: ChangeEvent<HTMLInputElement>) =>
              onChange({ selectionReason: e.target.value })
            }
          />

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

          <div className="overflow-x-auto rounded-sm border border-border">
            <table className="w-full border-collapse text-sm/5">
              <thead>
                <tr className="bg-surface-2 text-xs/5 text-text-muted">
                  <th className="w-10 px-4 py-2.5">
                    <input
                      type="checkbox"
                      checked={allFilteredSelected}
                      onChange={toggleAll}
                      aria-label={t('profits.step2.selectAll')}
                      className="size-4 cursor-pointer accent-primary"
                    />
                  </th>
                  <th className="px-3 py-2.5 text-start font-medium">
                    {t('profits.step3.columns.shareholder')}
                  </th>
                  <th className="px-3 py-2.5 text-start font-medium">
                    {t('profits.step2.columnCapital')}
                  </th>
                  <th className="px-3 py-2.5 text-start font-medium">
                    {t('profits.step2.columnStatus')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((sh) => {
                  return (
                    <tr key={sh.id} className="border-t border-border transition-colors even:bg-row-stripe hover:bg-row-hover">
                      <td className="px-4 py-3 text-center">
                        <input
                          type="checkbox"
                          checked={selected.has(sh.id)}
                          onChange={() => toggle(sh.id)}
                          aria-label={sh.name}
                          className="size-4 cursor-pointer accent-primary"
                        />
                      </td>
                      <td className="px-3 py-3">
                        <span className="font-semibold text-heading">{sh.name}</span>{' '}
                        <bdi dir="ltr" className="text-xs/4.5 text-text-muted tabular-nums">
                          ({sh.accountNumber})
                        </bdi>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex flex-col items-start">
                          <Amount
                            value={centsToAmountString(
                              computeShareholderCapitalCents(sh, draft.exchangeRates),
                            )}
                            currency="USD"
                            tone="capital"
                          />
                          {sh.balances.some((b) => b.currency !== 'USD') && (
                            <span className="flex flex-wrap gap-x-2 text-[11px]/4 text-text-muted">
                              {sh.balances.map((b) => (
                                <Amount
                                  key={b.currency}
                                  value={b.amount}
                                  currency={
                                    b.currency === 'GOLD' ? t('profits.units.goldGram') : b.currency
                                  }
                                  className="text-[11px]!"
                                />
                              ))}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <span className="rounded-full bg-success-soft px-2.5 py-0.5 text-xs/5 font-medium text-success">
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
