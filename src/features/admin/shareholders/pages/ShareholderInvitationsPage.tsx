import { useMemo, useState, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { env } from '@/configs/env';
import { PATHS } from '@/configs/paths';
import { PERM } from '@/configs/permissions';
import { useCan } from '@/hooks/useCan';
import { Alert, Button, ResponsiveDataTable, StatusBadge, type ResponsiveColumn } from '@/ui';
import { ShareholderInvitationDialog, type InvitationAction } from '../components/ShareholderInvitationDialog.tsx';
import { ShareholderActionGuard, ShareholderPageState } from '../components/ShareholderPageState.tsx';
import { useShareholderSubPage } from '../hooks/useShareholderPage.tsx';
import { fetchShareholderInvitations, openInvitationOf } from '../services/shareholderInvitationsApi.ts';
import { getLiveMockShareholders } from '../services/shareholdersApi.ts';
import type { ShareholderInvitation } from '../types/shareholderInvitations.types.ts';

const BADGES = { pending: 'pending', expired: 'expired', accepted: 'approved', cancelled: 'rejected', revoked: 'closed' };

/** نتيجة الإجراء تظهر أعلى الصفحة، فننقل الشاشة إليها إن كان المستخدم قد نزل */
const reveal = (el: HTMLElement | null) => el?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="text-xs/5 text-text-muted">{label}</dt>
      <dd className="m-0 text-sm/5.5 font-semibold text-heading">{children}</dd>
    </div>
  );
}

/**
 * دعوات تفعيل حساب المساهم (02.09–02.13): `/admin/shareholders/:id/invitations`.
 * الخادم لا يعيد اسم المساهم مع دعواته ولا يملك مسارًا لقراءة ملفه، فيأتي الاسم من الشاشة السابقة (`state.name`).
 */
export function ShareholderInvitationsPage() {
  const { t } = useTranslation();
  const k = 'shareholders.invitations';
  const can = useCan();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { shareholderId = '' } = useParams();
  const canView = can(PERM.shareholderInvitesView);
  const canManage = can(PERM.shareholderInvitesManage);
  const [action, setAction] = useState<InvitationAction | null>(null);
  const [result, setResult] = useState<{ action: InvitationAction; invitation: ShareholderInvitation } | null>(null);

  const record = env.useMocks ? getLiveMockShareholders().find((s) => s.id === shareholderId) : undefined;
  const knownName = record?.name ?? (location.state as { name?: string } | null)?.name;
  const name = knownName ?? t(`${k}.unnamed`, { id: shareholderId });

  const canGoBack = location.key !== 'default';
  const back = useMemo(
    () => (
      <Button variant="secondary" onClick={() => (canGoBack ? navigate(-1) : navigate(PATHS.admin.shareholders))}>
        {t(`${k}.back`)}
      </Button>
    ),
    [canGoBack, navigate, t],
  );
  useShareholderSubPage(t(`${k}.title`), shareholderId, knownName, back);

  const queryKey = ['admin', 'shareholder-invitations', shareholderId];
  const query = useQuery({ queryKey, queryFn: () => fetchShareholderInvitations(shareholderId), enabled: canView });
  const refresh = () => void queryClient.invalidateQueries({ queryKey });

  const list = query.data ?? [];
  const open = openInvitationOf(list);
  const activated = list.some((i) => i.status === 'accepted');
  const phone = record?.phone ?? list[0]?.phone;

  const columns = useMemo<ResponsiveColumn<ShareholderInvitation>[]>(
    () => [
      { key: 'issuedAt', label: t(`${k}.columns.issuedAt`), render: (i) => <bdi dir="ltr" className="tabular-nums">{i.issuedAt}</bdi> },
      { key: 'expiresAt', label: t(`${k}.columns.expiresAt`), render: (i) => <bdi dir="ltr" className="tabular-nums">{i.expiresAt}</bdi> },
      { key: 'phone', label: t(`${k}.columns.phone`), render: (i) => <bdi dir="ltr" className="tabular-nums">{i.phone}</bdi> },
      { key: 'issuedBy', label: t(`${k}.columns.issuedBy`), render: (i) => i.issuedBy ?? '—' },
      {
        key: 'status',
        label: t(`${k}.columns.status`),
        render: (i) => (
          <div className="flex flex-col items-start gap-1">
            <StatusBadge status={BADGES[i.status]} label={t(`${k}.statuses.${i.status}`)} />
            {i.cancelledReason && <span className="text-xs/4.5 text-text-muted">{i.cancelledReason}</span>}
          </div>
        ),
      },
    ],
    [t],
  );

  if (!canView) return <ShareholderActionGuard title={t(`${k}.guardTitle`)} body={t(`${k}.guardBody`)} />;

  const start = (next: InvitationAction) => {
    setResult(null);
    setAction(next);
  };

  return (
    <ShareholderPageState isLoading={query.isLoading} isError={query.isError} isMissing={!query.data} onRetry={() => void query.refetch()}>
      <div className="flex flex-col gap-5">
        {result && (
          <div key={result.invitation.id + result.action} ref={reveal} className="scroll-mt-24">
            <Alert tone="success" title={t(`${k}.${result.action}.doneTitle`)}>
              {result.action === 'cancel' ? (
                t(`${k}.cancel.doneBody`)
              ) : (
                <>
                  {t(`${k}.sentTo`)} <bdi dir="ltr">{result.invitation.phone}</bdi> · {t(`${k}.validUntil`)}{' '}
                  <bdi dir="ltr">{result.invitation.expiresAt}</bdi>
                </>
              )}
            </Alert>
          </div>
        )}

        <section className="flex flex-col gap-4 rounded-md border border-border bg-surface p-4 shadow-card sm:p-6">
          <h2 className="m-0 text-lg/7 font-semibold text-heading">{name}</h2>
          <dl className="m-0 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {record && <Fact label={t(`${k}.membership`)}>{t(`status.${record.status}`)}</Fact>}
            <Fact label={t(`${k}.phone`)}>{phone ? <bdi dir="ltr">{phone}</bdi> : '—'}</Fact>
            <Fact label={t(`${k}.activation`)}>
              {t(`${k}.${activated ? 'activated' : open?.status === 'pending' ? 'waiting' : 'notActivated'}`)}
            </Fact>
          </dl>

          <div className="flex flex-col gap-3 border-t border-border pt-4">
            <h3 className="m-0 text-base/6 font-semibold text-heading">{t(`${k}.listTitle`)}</h3>
            <ResponsiveDataTable columns={columns} rows={list} primaryKey="issuedAt" emptyText={t(`${k}.empty`)} />
          </div>

          {!activated && (
            <Alert tone="info" title={t(open ? `${k}.singleTitle` : `${k}.independentTitle`)}>
              {t(open ? `${k}.singleBody` : `${k}.independentBody`)}
            </Alert>
          )}

          {canManage && !activated && (
            <div className="flex flex-wrap gap-2.5">
              {open ? (
                <>
                  <Button onClick={() => start('reissue')}>{t(`${k}.reissue.button`)}</Button>
                  <Button variant="danger" onClick={() => start('cancel')}>{t(`${k}.cancel.button`)}</Button>
                </>
              ) : (
                <Button onClick={() => start('send')}>{t(`${k}.send.button`)}</Button>
              )}
            </div>
          )}
        </section>

        {action && (
          <ShareholderInvitationDialog
            action={action}
            shareholderId={shareholderId}
            name={name}
            phone={phone}
            onClose={() => setAction(null)}
            onFailed={refresh}
            onDone={(invitation) => {
              setResult({ action, invitation });
              setAction(null);
              refresh();
            }}
          />
        )}
      </div>
    </ShareholderPageState>
  );
}
