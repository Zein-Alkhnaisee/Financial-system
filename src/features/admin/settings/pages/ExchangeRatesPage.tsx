import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { isApiError } from '@/api';
import { AsyncState } from '@/components';
import { PATHS } from '@/configs/paths';
import { PERM } from '@/configs/permissions';
import { useCan } from '@/hooks/useCan';
import { useHeaderActions, useHeaderMeta } from '@/layouts/DashboardLayout';
import { Alert, Button, ConfirmDialog, EmptyState, TextField } from '@/ui';
import { RATE_CHANGED, fetchExchangeRates, normalizeRate, updateExchangeRate, type ExchangeRate } from '../services/exchangeRatesApi.ts';

const BASE = 'USD';
const QUERY_KEY = ['admin', 'exchange-rates'];
const reveal = (el: HTMLElement | null) => el?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });

type Notice = { tone: 'success' | 'warning' | 'danger'; title: string; body: string };

/** أسعار تحويل العملات إلى الدولار (SA-S03) — `/admin/settings/exchange-rates` */
export function ExchangeRatesPage() {
  const { t } = useTranslation();
  const k = 'settings.rates';
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const can = useCan();
  const canView = can(PERM.exchangeRatesView);
  const canManage = can(PERM.exchangeRatesManage);
  const [pending, setPending] = useState<{ rate: ExchangeRate; next: string } | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

  useHeaderMeta({
    title: t(`${k}.title`),
    breadcrumb: [{ label: t('nav.settings'), href: `#${PATHS.admin.settings}` }, { label: t(`${k}.title`) }],
  });
  useHeaderActions(
    useMemo(
      () => <Button variant="secondary" onClick={() => navigate(PATHS.admin.settings)}>{t(`${k}.back`)}</Button>,
      [navigate, t],
    ),
  );

  const query = useQuery({ queryKey: QUERY_KEY, queryFn: fetchExchangeRates, enabled: canView });
  const save = useMutation({
    mutationFn: ({ rate, next }: { rate: ExchangeRate; next: string }) => updateExchangeRate(rate, next),
    onSuccess: (saved) => {
      queryClient.setQueryData<ExchangeRate[]>(QUERY_KEY, (old) => old?.map((r) => (r.currency === saved.currency ? saved : r)));
      setNotice({ tone: 'success', title: t(`${k}.savedTitle`), body: t(`${k}.savedBody`, { code: saved.currency, rate: saved.usdPerUnit }) });
    },
    onError: (error) => {
      const changed = isApiError(error) && error.code === RATE_CHANGED;
      // السعر المعروض قديم: نجلب الجديد ليقرر الأدمن على أساسه
      if (changed) void queryClient.invalidateQueries({ queryKey: QUERY_KEY });
      setNotice({
        tone: changed ? 'warning' : 'danger',
        title: t(`${k}.${changed ? 'changedTitle' : 'failedTitle'}`),
        body: changed
          ? t(`${k}.changedBody`)
          : isApiError(error)
            ? error.errors?.usd_per_unit?.[0] ?? error.message
            : t(`${k}.failedBody`),
      });
    },
    onSettled: () => setPending(null),
  });

  if (!canView) {
    return (
      <section className="rounded-md border border-border bg-surface p-6 shadow-card">
        <EmptyState title={t(`${k}.guardTitle`)} description={t(`${k}.guardBody`)} />
      </section>
    );
  }

  const rates = query.data?.filter((r) => r.currency !== BASE) ?? [];

  return (
    <AsyncState isLoading={query.isLoading} isError={query.isError} onRetry={() => void query.refetch()}>
      <div className="flex flex-col gap-5">
        {notice && (
          <div key={notice.title + notice.body} ref={reveal} className="scroll-mt-24">
            <Alert tone={notice.tone} title={notice.title}>{notice.body}</Alert>
          </div>
        )}
        <section className="flex flex-col gap-5 rounded-md border border-border bg-surface p-4 shadow-card sm:p-6">
          <p className="m-0 text-sm/6 text-text-muted">{t(`${k}.subtitle`)}</p>
          <dl className="m-0 grid grid-cols-2 gap-4 border-b border-border pb-4">
            <div>
              <dt className="text-xs/5 text-text-muted">{t(`${k}.reference`)}</dt>
              <dd className="m-0 font-semibold text-heading"><bdi dir="ltr">{BASE}</bdi></dd>
            </div>
            <div>
              <dt className="text-xs/5 text-text-muted">{t(`${k}.fixed`)}</dt>
              <dd className="m-0 font-semibold text-heading tabular-nums"><bdi dir="ltr">1.00000000</bdi></dd>
            </div>
          </dl>

          {rates.length === 0 && <EmptyState title={t(`${k}.emptyTitle`)} description={t(`${k}.emptyBody`)} />}
          {rates.map((rate) => (
            // نسخة جديدة = سعر جديد من الخادم، فيبدأ الحقل منه
            <RateRow
              key={`${rate.currency}-${rate.version}`}
              rate={rate}
              readOnly={!canManage}
              onSave={(next) => {
                setNotice(null);
                setPending({ rate, next });
              }}
            />
          ))}

          <Alert tone="info" title={t(`${k}.noticeTitle`)}>{t(`${k}.noticeBody`)}</Alert>
        </section>

        {pending && (
          <ConfirmDialog
            open
            id="confirm-exchange-rate"
            title={t(`${k}.confirmTitle`, { name: pending.rate.name })}
            confirmLabel={t(`${k}.save`)}
            cancelLabel={t('common.cancel')}
            loading={save.isPending}
            onCancel={() => setPending(null)}
            onConfirm={() => save.mutate(pending)}
          >
            <dl className="m-0 grid grid-cols-2 gap-3 rounded-sm bg-surface-2 px-4 py-3">
              {([['current', pending.rate.usdPerUnit ?? '—'], ['next', pending.next]] as const).map(([key, value]) => (
                <div key={key}>
                  <dt className="text-xs/5 text-text-muted">{t(`${k}.${key}`)}</dt>
                  <dd className="m-0 font-semibold text-heading tabular-nums"><bdi dir="ltr">{value}</bdi></dd>
                </div>
              ))}
            </dl>
          </ConfirmDialog>
        )}
      </div>
    </AsyncState>
  );
}

function RateRow({ rate, readOnly, onSave }: { rate: ExchangeRate; readOnly: boolean; onSave: (next: string) => void }) {
  const { t } = useTranslation();
  const k = 'settings.rates';
  const [value, setValue] = useState(rate.usdPerUnit ?? '');
  const [invalid, setInvalid] = useState(false);
  const next = normalizeRate(value);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (next) onSave(next);
    else setInvalid(true);
  }

  return (
    <form onSubmit={submit} noValidate className="grid grid-cols-1 items-start gap-3 sm:grid-cols-[1fr_auto]">
      <TextField
        id={`rate-${rate.currency}`}
        label={t(`${k}.rateLabel`, { name: rate.name, code: rate.currency })}
        placeholder={t(`${k}.unset`)}
        hint={rate.updatedAt ? t(`${k}.hintUpdated`, { at: rate.updatedAt }) : t(`${k}.hint`)}
        dir="ltr"
        inputMode="decimal"
        value={value}
        disabled={readOnly}
        error={invalid ? t(`${k}.invalid`) : undefined}
        onChange={(e: ChangeEvent<HTMLInputElement>) => {
          setValue(e.target.value);
          setInvalid(false);
        }}
      />
      {!readOnly && (
        <Button type="submit" className="sm:mt-6.5" disabled={next !== null && next === rate.usdPerUnit}>
          {t(`${k}.save`)}
        </Button>
      )}
    </form>
  );
}
