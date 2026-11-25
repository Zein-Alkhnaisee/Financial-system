import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Amount, Button, SearchInput } from '@/ui';
import type {
  ActiveShareholderCapital,
  PreviousDistributionMeta,
  ProfitDistributionDraft,
  ShareholderCurrencyBalance,
} from '../types/profits.types.ts';
import { centsToAmountString, computeShareholderCapitalCents } from '../utils/profitMath.ts';
import { RadioOptionCard } from './RadioOptionCard.tsx';

export function formatBalancesSubtext(
  balances: ShareholderCurrencyBalance[],
  goldUnitLabel: string,
): string | null {
  const hasNonUsd = balances.some((b) => b.currency !== 'USD');
  if (!hasNonUsd) return null;
  return balances
    .map((b) => (b.currency === 'GOLD' ? `${b.amount} ${goldUnitLabel}` : `${b.amount} ${b.currency}`))
    .join(' + ');
}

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

  const filteredShareholders = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return shareholders;
    return shareholders.filter(
      (sh) => sh.name.toLowerCase().includes(q) || sh.accountNumber.toLowerCase().includes(q),
    );
  }, [shareholders, search]);

  const selectedSet = useMemo(() => new Set(draft.selectedShareholderIds), [draft.selectedShareholderIds]);
  const allFilteredSelected =
    filteredShareholders.length > 0 && filteredShareholders.every((sh) => selectedSet.has(sh.id));

  const toggleShareholder = (id: string) => {
    const next = new Set(draft.selectedShareholderIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    onChange({ selectedShareholderIds: Array.from(next) });
  };

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      const filteredIds = new Set(filteredShareholders.map((sh) => sh.id));
      onChange({
        selectedShareholderIds: draft.selectedShareholderIds.filter((id) => !filteredIds.has(id)),
      });
    } else {
      const next = new Set(draft.selectedShareholderIds);
      for (const sh of filteredShareholders) {
        next.add(sh.id);
      }
      onChange({ selectedShareholderIds: Array.from(next) });
    }
  };

  const canProceed = draft.scope === 'all_active' || draft.selectedShareholderIds.length > 0;

  return (
    <section className="flex flex-col gap-5 rounded-[12px] border border-border bg-surface p-4 shadow-[var(--shadow-card)] sm:p-6">
      <h2 className="m-0 text-base/6 font-semibold text-heading">{t('profits.step2.sectionTitle')}</h2>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <RadioOptionCard
          name="profit-scope"
          value="all_active"
          checked={draft.scope === 'all_active'}
          title={t('profits.step2.allActiveTitle')}
          description={t('profits.step2.allActiveDesc', { count: previousMeta.activeShareholdersCount })}
          onSelect={() => onChange({ scope: 'all_active' })}
        />
        <RadioOptionCard
          name="profit-scope"
          value="selected"
          checked={draft.scope === 'selected'}
          title={t('profits.step2.selectedTitle')}
          description={t('profits.step2.selectedDesc')}
          onSelect={() => onChange({ scope: 'selected' })}
        />
      </div>

      {draft.scope === 'selected' && (
        <div className="flex flex-col gap-3">
          <div className="w-full sm:max-w-sm [&_[data-rl-field]]:w-full">
            <SearchInput
              id="profit-shareholders-search"
              label={t('profits.step2.searchPlaceholder')}
              placeholder={t('profits.step2.searchPlaceholder')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="overflow-hidden rounded-[10px] border border-border">
            <div className="flex items-center justify-between bg-surface-2 px-4 py-2.5 text-xs/5">
              <span className="font-semibold text-heading">
                {t('profits.step2.activeListHeader', { count: filteredShareholders.length })}
              </span>
              <button
                type="button"
                onClick={toggleSelectAll}
                className="cursor-pointer border-0 bg-transparent p-0 text-xs/5 font-semibold text-primary-text hover:underline"
              >
                {allFilteredSelected ? t('profits.step2.clearAll') : t('profits.step2.selectAll')}
              </button>
            </div>

            <div className="divide-y divide-border">
              {filteredShareholders.map((sh) => {
                const checked = selectedSet.has(sh.id);
                const capitalUsd = centsToAmountString(
                  computeShareholderCapitalCents(sh, draft.exchangeRates),
                );
                const subtext = formatBalancesSubtext(sh.balances, t('profits.units.goldGram'));

                return (
                  <label
                    key={sh.id}
                    className="flex cursor-pointer flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 transition-colors hover:bg-primary-soft/60 sm:flex-nowrap"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleShareholder(sh.id)}
                        className="size-4 shrink-0 cursor-pointer accent-primary"
                      />
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate text-sm/5 font-semibold text-heading">{sh.name}</span>
                        <bdi dir="ltr" className="text-xs/4.5 tabular-nums text-text-muted">
                          {sh.accountNumber}
                        </bdi>
                      </span>
                    </span>

                    <span className="flex shrink-0 flex-col items-end text-end">
                      <Amount value={capitalUsd} currency="USD" tone="capital" />
                      {subtext && <span className="text-[11px]/4 text-text-muted">{subtext}</span>}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
        <Button variant="ghost" onClick={onBack}>
          {t('profits.actions.previous')}
        </Button>
        <Button variant="primary" disabled={!canProceed} onClick={onNext}>
          {t('profits.step2.nextPreview')}
        </Button>
      </div>
    </section>
  );
}
