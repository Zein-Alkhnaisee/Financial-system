import { useMemo, useState, type ChangeEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import {
  AnimatedNumber,
  EmptyState,
  ResponsiveDataTable,
  SearchInput,
  StatCard,
  StatusBadge,
  type ResponsiveColumn,
} from '@/ui';
import { AsyncState } from '@/components';
import { env } from '@/configs/env';
import { PERM } from '@/configs/permissions';
import { useCan } from '@/hooks/useCan';
import { getPlatformCompanies } from '../services/companiesApi.ts';
import type { PlatformCompany } from '../types/companies.types.ts';

/**
 * شاشة الشركات لمدير المنصة (/admin/companies):
 * يرى مدير المنصة قائمة الشركات وإحصائياتها العامة فقط، دون الوصول إلى مساهمي أي شركة أو أرقامها المالية.
 */
export function CompaniesPage() {
  const { t } = useTranslation();
  const can = useCan();
  const [params] = useSearchParams();

  const canView = can(PERM.platformCompaniesView);
  const preview = env.useMocks ? params.get('preview') : null;

  const [search, setSearch] = useState('');

  const query = useQuery({
    queryKey: ['platform', 'companies', preview],
    queryFn: () => getPlatformCompanies(preview),
    enabled: canView && preview !== 'loading',
  });

  const data = query.data;
  const allCompanies = useMemo(() => data?.companies ?? [], [data]);

  const filteredCompanies = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return allCompanies;
    return allCompanies.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.superAdminName.toLowerCase().includes(q) ||
        c.superAdminEmail.toLowerCase().includes(q),
    );
  }, [allCompanies, search]);

  const columns = useMemo<ResponsiveColumn<PlatformCompany>[]>(
    () => [
      {
        key: 'name',
        label: t('platformCompanies.columns.company'),
        render: (row) => <span className="font-semibold text-heading">{row.name}</span>,
      },
      {
        key: 'superAdmin',
        label: t('platformCompanies.columns.superAdmin'),
        render: (row) => (
          <div className="flex flex-col gap-0.5">
            <span className="font-medium text-heading">{row.superAdminName}</span>
            <bdi dir="ltr" className="w-fit text-xs/4.5 text-text-muted">
              {row.superAdminEmail}
            </bdi>
          </div>
        ),
      },
      {
        key: 'shareholdersCount',
        label: t('platformCompanies.columns.shareholders'),
        render: (row) => (
          <bdi dir="ltr" className="tabular-nums text-text">
            {row.shareholdersCount}
          </bdi>
        ),
      },
      {
        key: 'adminsCount',
        label: t('platformCompanies.columns.admins'),
        render: (row) => (
          <bdi dir="ltr" className="tabular-nums text-text">
            {row.adminsCount}
          </bdi>
        ),
      },
      {
        key: 'createdAt',
        label: t('platformCompanies.columns.createdAt'),
        render: (row) => (
          <bdi dir="ltr" className="whitespace-nowrap tabular-nums text-text-muted">
            {row.createdAt}
          </bdi>
        ),
      },
      {
        key: 'status',
        label: t('platformCompanies.columns.status'),
        render: (row) => (
          <StatusBadge
            status={row.status}
            label={t(`platformCompanies.statuses.${row.status}`)}
          />
        ),
      },
    ],
    [t],
  );

  if (!canView) {
    return (
      <section className="rounded-md border border-border bg-surface p-6 shadow-card">
        <EmptyState
          title={t('platformCompanies.guardTitle')}
          description={t('platformCompanies.guardBody')}
        />
      </section>
    );
  }

  const isLoading = preview === 'loading' || query.isLoading;

  return (
    <div className="flex flex-1 flex-col gap-5">
      <AsyncState
        isLoading={isLoading}
        isError={query.isError}
        isEmpty={!isLoading && !query.isError && allCompanies.length === 0}
        empty={{
          title: t('platformCompanies.emptyTitle'),
          description: t('platformCompanies.emptyBody'),
        }}
        onRetry={() => query.refetch()}
      >
        {data && (
          <>
            {/* بطاقات الإحصاء الثلاث */}
            <div className="rl-stagger grid grid-cols-1 gap-4 sm:grid-cols-3">
              <StatCard
                label={t('platformCompanies.kpis.companies')}
                value={<AnimatedNumber value={data.totalCompanies} />}
                hint={t('platformCompanies.kpis.companiesHint', {
                  active: data.activeCompanies,
                  suspended: data.suspendedCompanies,
                })}
              />
              <StatCard
                label={t('platformCompanies.kpis.shareholders')}
                value={<AnimatedNumber value={data.totalShareholders} />}
              />
              <StatCard
                label={t('platformCompanies.kpis.admins')}
                value={<AnimatedNumber value={data.totalAdmins} />}
              />
            </div>

            {/* البحث والعداد */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="w-full sm:max-w-sm">
                <SearchInput
                  id="platform-companies-search"
                  label={t('platformCompanies.searchLabel')}
                  placeholder={t('platformCompanies.searchPlaceholder')}
                  value={search}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
                />
              </div>
              <span className="text-xs/5 whitespace-nowrap text-text-muted tabular-nums sm:pb-2">
                {t('platformCompanies.count', { count: filteredCompanies.length })}
              </span>
            </div>

            {filteredCompanies.length === 0 ? (
              <section className="rounded-md border border-border bg-surface p-6 shadow-card">
                <EmptyState
                  title={t('platformCompanies.noMatchTitle')}
                  description={t('platformCompanies.noMatchBody')}
                />
              </section>
            ) : (
              <ResponsiveDataTable
                columns={columns}
                rows={filteredCompanies}
                primaryKey="name"
              />
            )}

            <p className="m-0 text-xs/5 text-text-muted">
              {t('platformCompanies.scopeNote')}
            </p>
          </>
        )}
      </AsyncState>
    </div>
  );
}
