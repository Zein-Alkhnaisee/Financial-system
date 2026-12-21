import { useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  CalendarPlus,
  Check,
  ChevronDown,
  Info,
  History,
  KeyRound,
  LogIn,
  Mail,
  MailCheck,
  MonitorSmartphone,
  Phone,
  ReceiptText,
  RotateCcw,
  Send,
  ShieldCheck,
  ShieldOff,
  UserCheck,
  UserCog,
  UserPlus,
  UserX,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Amount, Button, ResponsiveDataTable, StatusBadge } from '@/ui';
import { cx } from '@/ui/lib/cx';
import { ASSIGNABLE_PERMISSIONS, PERMISSION_GROUPS } from '../mocks/admins.mock.ts';
import type { AdminAccountEvent, AdminAccountEventType, AdminDetails, AdminOperation, AdminOperationType, AdminSession } from '../types/admins.types.ts';
import { usePermissionLabel } from './usePermissionLabel.ts';

export const DETAILS_CARD = 'rounded-xl border border-border bg-surface shadow-[var(--shadow-card)]';

function Ltr({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <bdi dir="ltr" className={cx('tabular-nums', className)}>
      {children}
    </bdi>
  );
}

function CardTitle({ icon: Icon, title, aside }: { icon: LucideIcon; title: string; aside?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="m-0 inline-flex items-center gap-2 text-base font-semibold text-heading">
        <span className="inline-flex size-8 items-center justify-center rounded-lg bg-primary-soft text-primary-text" aria-hidden="true">
          <Icon size={16} strokeWidth={2} />
        </span>
        {title}
      </h2>
      {aside}
    </div>
  );
}

interface StatTileProps {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  hint: string;
  tone?: 'primary' | 'capital';
}

function StatTile({ icon: Icon, label, value, hint, tone = 'primary' }: StatTileProps) {
  return (
    <div className="flex min-w-0 items-center gap-3 px-4 py-3.5 sm:px-5 sm:py-4">
      <span
        className={cx(
          'inline-flex size-11 shrink-0 items-center justify-center rounded-xl',
          tone === 'capital' ? 'bg-capital-soft text-capital' : 'bg-primary-soft text-primary-text',
        )}
        aria-hidden="true"
      >
        <Icon size={20} strokeWidth={2} />
      </span>
      <div className="flex min-w-0 flex-col">
        <span className="text-xs font-medium text-text-muted">{label}</span>
        <span className="truncate text-2xl/8 font-semibold text-heading tabular-nums">{value}</span>
        <span className="text-xs text-text-muted">{hint}</span>
      </div>
    </div>
  );
}

/** رأس الصفحة: الصورة والاسم والشارات ووسائل التواصل، ثم أرقام النشاط */
export function AdminHero({ details }: { details: AdminDetails }) {
  const { t } = useTranslation();
  const { admin, stats } = details;
  const k = 'admins.detailsPage';

  return (
    <section className={cx(DETAILS_CARD, 'overflow-hidden')}>
      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex min-w-0 items-center gap-4">
          <span
            className="relative inline-flex size-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-surface to-surface-2 text-xl font-semibold text-primary-text shadow-sm ring-1 ring-border"
            aria-hidden="true"
          >
            {admin.name.trim().charAt(0)}
            <span
              className={cx(
                'absolute end-0 bottom-0 size-3.5 rounded-full border-2 border-surface',
                admin.status === 'active' ? 'bg-success' : 'bg-danger',
              )}
            />
          </span>
          <div className="flex min-w-0 flex-col gap-1.5">
            <h2 className="m-0 truncate text-xl/7 font-semibold text-heading">{admin.name}</h2>
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={cx(
                  'rounded-full px-2 py-0.5 text-[11px]/4 font-semibold',
                  admin.isSuperAdmin ? 'bg-accent text-on-accent' : 'bg-primary-soft text-primary-text',
                )}
              >
                {admin.isSuperAdmin ? t(`${k}.roleSuperAdmin`) : t(`${k}.roleAdmin`)}
              </span>
              <StatusBadge status={admin.status} label={t(`status.${admin.status}`)} />
              <span
                className={cx(
                  'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px]/4 font-semibold',
                  admin.twoFactorEnabled ? 'bg-success-soft text-success' : 'bg-surface-2 text-text-muted',
                )}
              >
                {admin.twoFactorEnabled ? <ShieldCheck size={12} aria-hidden="true" /> : <ShieldOff size={12} aria-hidden="true" />}
                2FA
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-1.5 text-[13px] sm:items-end">
          <a
            href={`mailto:${admin.email}`}
            className="inline-flex max-w-full items-center gap-2 text-heading no-underline hover:text-primary-text hover:underline"
          >
            <Mail size={14} className="shrink-0 text-text-muted" aria-hidden="true" />
            <Ltr className="truncate">{admin.email}</Ltr>
          </a>
          {details.phone && (
            <span className="inline-flex items-center gap-2 text-heading">
              <Phone size={14} className="shrink-0 text-text-muted" aria-hidden="true" />
              <Ltr>{details.phone}</Ltr>
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 border-t border-border md:grid-cols-3 max-md:[&>*+*]:border-t md:[&>*+*]:border-s [&>*+*]:border-border">
        <StatTile icon={Users} label={t(`${k}.stats.shareholders`)} value={stats.shareholdersAdded} hint={t(`${k}.stats.shareholdersHint`)} />
        <StatTile
          icon={ReceiptText}
          label={t(`${k}.stats.deposits`)}
          value={stats.depositsCount}
          hint={stats.lastDepositAt ? t(`${k}.stats.depositsLast`, { date: stats.lastDepositAt }) : t(`${k}.stats.depositsNone`)}
        />
        <StatTile
          icon={Wallet}
          tone="capital"
          label={t(`${k}.stats.total`)}
          value={<Amount value={stats.depositsTotal} tone="capital" size="2xl" />}
          hint={stats.depositsCurrency}
        />
      </div>
    </section>
  );
}

/** بيانات الحساب، كل سطر بأيقونته */
export function AdminAccountCard({ details }: { details: AdminDetails }) {
  const { t } = useTranslation();
  const { admin } = details;
  const k = 'admins.detailsPage.profile';

  const sessions =
    details.openSessions === 0
      ? t(`${k}.noSessions`)
      : details.openSessions === 1
        ? t(`${k}.oneSession`)
        : details.openSessions === 2
          ? t(`${k}.twoSessions`)
          : t(`${k}.manySessions`, { count: details.openSessions });

  const rows: Array<{ icon: LucideIcon; label: string; value: ReactNode }> = [
    { icon: CalendarPlus, label: t(`${k}.joinedAt`), value: <Ltr>{admin.joinedAt}</Ltr> },
    { icon: UserPlus, label: t(`${k}.invitedBy`), value: details.invitedBy ?? t(`${k}.founder`) },
    { icon: LogIn, label: t(`${k}.lastLogin`), value: admin.lastLoginAt ? <Ltr>{admin.lastLoginAt}</Ltr> : t(`${k}.never`) },
    {
      icon: MonitorSmartphone,
      label: t(`${k}.sessions`),
      value: (
        <span className="inline-flex items-center gap-1.5">
          {details.openSessions > 0 && <span className="size-1.5 rounded-full bg-success" aria-hidden="true" />}
          {sessions}
        </span>
      ),
    },
    {
      icon: KeyRound,
      label: t(`${k}.twoFactor`),
      value: (
        <span className={admin.twoFactorEnabled ? 'text-success' : 'text-text-muted'}>
          {admin.twoFactorEnabled ? t(`${k}.twoFactorOn`) : t(`${k}.twoFactorOff`)}
        </span>
      ),
    },
  ];

  return (
    <section className={cx(DETAILS_CARD, 'flex flex-col gap-3 p-4 sm:p-5')}>
      <CardTitle icon={UserCog} title={t('admins.editDialog.accountSection')} />
      <dl className="m-0 flex flex-col">
        {rows.map(({ icon: Icon, label, value }) => (
          <div key={label} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-dashed border-border py-3 text-sm last:border-b-0 last:pb-0">
            <Icon size={16} strokeWidth={1.9} className="shrink-0 text-text-muted" aria-hidden="true" />
            <dt className="flex-1 text-text-muted">{label}</dt>
            <dd className="m-0 min-w-0 truncate text-end font-medium text-heading">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** ملخّص الصلاحيات: شريط تقدّم ثم مجموعات ✓/✕ */
export function AdminPermissionsCard({ details }: { details: AdminDetails }) {
  const { t } = useTranslation();
  const labelOf = usePermissionLabel();
  const { admin } = details;
  const granted = admin.isSuperAdmin ? ASSIGNABLE_PERMISSIONS.map((p) => p.key) : admin.permissions;
  const total = ASSIGNABLE_PERMISSIONS.length;
  const k = 'admins.detailsPage.permissions';
  const [showMatrix, setShowMatrix] = useState(false);

  return (
    <section className={cx(DETAILS_CARD, 'flex flex-col gap-4 p-4 sm:p-5')}>
      <CardTitle
        icon={ShieldCheck}
        title={t(`${k}.titleWithCount`, { count: granted.length, total })}
        aside={
          <span className="text-xs font-medium text-text-muted tabular-nums">
            {t(`${k}.count`, { count: granted.length, total })}
          </span>
        }
      />
      <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0" aria-label={t(`${k}.title`)}>
        {ASSIGNABLE_PERMISSIONS.filter((p) => granted.includes(p.key)).map((p) => (
          <li key={p.key} className="rounded-full bg-primary-soft px-2.5 py-1 text-xs/4 font-medium text-primary-text">
            {labelOf(p.key)}
          </li>
        ))}
        {granted.length === 0 && <li className="text-sm text-text-muted">{t('admins.noPermissions')}</li>}
      </ul>

      <button
        type="button"
        aria-expanded={showMatrix}
        onClick={() => setShowMatrix((v) => !v)}
        className="inline-flex w-fit cursor-pointer items-center gap-1 rounded-md border-0 bg-transparent px-1 py-0.5 text-sm font-medium text-primary-text hover:bg-primary-soft"
      >
        {showMatrix ? t(`${k}.hideMatrix`) : t(`${k}.showMatrix`)}
        <ChevronDown size={15} className={cx('transition-transform', showMatrix && 'rotate-180')} aria-hidden="true" />
      </button>

      {showMatrix && (
      <div className="grid flex-1 gap-3 sm:grid-cols-2">
        {PERMISSION_GROUPS.map((group) => {
          const perms = ASSIGNABLE_PERMISSIONS.filter((p) => p.group === group);
          const count = perms.filter((p) => granted.includes(p.key)).length;
          return (
            <div key={group} className="flex min-w-0 flex-col gap-2.5 rounded-lg bg-surface-2/60 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="m-0 text-[13px] font-semibold text-heading">{t(`admins.permissionGroups.${group}`)}</h3>
                <span className="text-[11px] font-medium text-text-muted tabular-nums">
                  {count}/{perms.length}
                </span>
              </div>
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {perms.map((p) => {
                  const has = granted.includes(p.key);
                  return (
                    <li key={p.key} className={cx('flex items-center gap-2 text-sm', has ? 'font-medium text-heading' : 'text-text-muted')}>
                      <span
                        className={cx(
                          'inline-flex size-5 shrink-0 items-center justify-center rounded-full',
                          has ? 'bg-success-soft text-success' : 'bg-surface text-text-muted/60 ring-1 ring-border',
                        )}
                        aria-hidden="true"
                      >
                        {has ? <Check size={12} strokeWidth={3} /> : <X size={11} strokeWidth={2.5} />}
                      </span>
                      <span>{labelOf(p.key)}</span>
                      <span className="sr-only">{has ? '✓' : '✕'}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>
      )}

      <p className="m-0 inline-flex items-center gap-1.5 text-xs text-text-muted">
        <History size={13} className="shrink-0" aria-hidden="true" />
        <span>
          {admin.isSuperAdmin
            ? t(`${k}.allPermissions`)
            : details.permissionsUpdatedAt
              ? t(`${k}.lastEdit`, { at: details.permissionsUpdatedAt, by: details.permissionsUpdatedBy ?? '—' })
              : t(`${k}.neverEdited`)}
        </span>
      </p>
    </section>
  );
}

const OPERATION_ICONS: Record<AdminOperationType, LucideIcon> = {
  capital_deposit: Wallet,
  shareholder_created: UserPlus,
  shareholder_updated: UserCog,
  shareholder_suspended: UserX,
};

export function OperationsTable({ rows }: { rows: AdminOperation[] }) {
  const { t } = useTranslation();
  const k = 'admins.detailsPage';
  return (
    <ResponsiveDataTable
      rows={rows}
      emptyText={t(`${k}.emptyOperations`)}
      primaryKey="operation"
      columns={[
        { key: 'at', label: t(`${k}.columns.time`), render: (r: AdminOperation) => <Ltr className="text-text-muted">{r.at}</Ltr> },
        {
          key: 'operation',
          label: t(`${k}.columns.operation`),
          render: (r: AdminOperation) => {
            const Icon = OPERATION_ICONS[r.type];
            return (
              <span className="inline-flex items-center gap-2 font-medium text-heading">
                <span
                  className={cx(
                    'inline-flex size-7 shrink-0 items-center justify-center rounded-lg',
                    r.type === 'capital_deposit' ? 'bg-capital-soft text-capital' : 'bg-primary-soft text-primary-text',
                  )}
                  aria-hidden="true"
                >
                  <Icon size={14} strokeWidth={2} />
                </span>
                {t(`${k}.operationTypes.${r.type}`)}
              </span>
            );
          },
        },
        { key: 'shareholder', label: t(`${k}.columns.shareholder`), render: (r: AdminOperation) => r.shareholderName },
        {
          key: 'amount',
          label: t(`${k}.columns.amount`),
          align: 'end',
          render: (r: AdminOperation) =>
            r.amount ? <Amount value={r.amount} tone="capital" className="font-semibold" /> : <span className="text-text-muted">—</span>,
        },
      ]}
    />
  );
}

const EVENT_STYLE: Record<AdminAccountEventType, { icon: LucideIcon; tone: string }> = {
  invite_sent: { icon: Send, tone: 'bg-primary-soft text-primary-text' },
  invite_accepted: { icon: MailCheck, tone: 'bg-success-soft text-success' },
  login: { icon: LogIn, tone: 'bg-info-soft text-info' },
  password_changed: { icon: KeyRound, tone: 'bg-warning-soft text-warning' },
  permissions_changed: { icon: ShieldCheck, tone: 'bg-primary-soft text-primary-text' },
  two_factor_enabled: { icon: ShieldCheck, tone: 'bg-success-soft text-success' },
  two_factor_reset: { icon: RotateCcw, tone: 'bg-warning-soft text-warning' },
  suspended: { icon: UserX, tone: 'bg-danger-soft text-danger' },
  reactivated: { icon: UserCheck, tone: 'bg-success-soft text-success' },
};

/** سجل الحساب كخط زمني: أيقونة ملوّنة لكل حدث، ثم التفاصيل ومن نفّذه ومتى */
export function AccountTimeline({ rows }: { rows: AdminAccountEvent[] }) {
  const { t } = useTranslation();
  const k = 'admins.detailsPage';
  if (rows.length === 0) {
    return (
      <p className="m-0 rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-text-muted">{t(`${k}.emptyEvents`)}</p>
    );
  }
  return (
    <ol className="m-0 flex list-none flex-col p-0">
      {rows.map((ev, i) => {
        const { icon: Icon, tone } = EVENT_STYLE[ev.type];
        const last = i === rows.length - 1;
        return (
          <li key={ev.id} className="relative flex gap-3.5 pb-4 last:pb-0">
            {!last && <span className="absolute start-[17px] top-9 bottom-0 w-px bg-border" aria-hidden="true" />}
            <span className={cx('relative inline-flex size-9 shrink-0 items-center justify-center rounded-full ring-4 ring-surface', tone)} aria-hidden="true">
              <Icon size={16} strokeWidth={2} />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-1 rounded-lg border border-border bg-surface px-3.5 py-2.5 transition-colors hover:bg-surface-2/50">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                <span className="text-sm font-semibold text-heading">{t(`${k}.eventTypes.${ev.type}`)}</span>
                <Ltr className="text-xs text-text-muted">{ev.at}</Ltr>
              </div>
              {ev.detail && <bdi className="text-[13px] text-text">{ev.detail}</bdi>}
              <span className="text-xs text-text-muted">
                {t(`${k}.columns.by`)}: <span className="font-medium text-text">{ev.actorName}</span>
              </span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function AuditLink({ href }: { href: string }) {
  const { t } = useTranslation();
  return (
    <a
      href={href}
      className="inline-flex w-fit items-center gap-1.5 rounded-md px-1 py-0.5 text-sm font-medium text-primary-text no-underline transition-colors hover:bg-primary-soft"
    >
      {t('admins.detailsPage.viewAllAudit')}
      <ArrowLeft size={15} strokeWidth={2} className="ltr:rotate-180" aria-hidden="true" />
    </a>
  );
}

/** ملاحظة ثابتة أعلى الصفحة (05.01) */
export function AdminNotice() {
  const { t } = useTranslation();
  return (
    <p className="m-0 flex items-start gap-2.5 rounded-lg border border-warning/40 bg-warning-soft px-4 py-3 text-sm/6 text-warning">
      <Info size={17} className="mt-1 shrink-0" aria-hidden="true" />
      {t('admins.detailsPage.notice')}
    </p>
  );
}

/** الجلسات النشطة للأدمن، مع إنهاء كل جلسة على حدة */
export function AdminSessionsCard({
  sessions,
  editable,
  onEnd,
}: {
  sessions: AdminSession[];
  editable: boolean;
  onEnd: (session: AdminSession) => void;
}) {
  const { t } = useTranslation();
  const k = 'admins.detailsPage.sessionsCard';
  return (
    <section className={cx(DETAILS_CARD, 'flex flex-col gap-3 p-4 sm:p-5')}>
      <CardTitle icon={MonitorSmartphone} title={t(`${k}.title`)} />
      {sessions.length === 0 ? (
        <p className="m-0 rounded-lg border border-dashed border-border px-4 py-6 text-center text-sm text-text-muted">{t(`${k}.empty`)}</p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {sessions.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface-2/50 px-3.5 py-3">
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="text-sm font-semibold text-heading">
                  <bdi dir="ltr">{s.device}</bdi>
                </span>
                <span className="text-xs text-text-muted">
                  {t(`${k}.lastActive`)}: <Ltr>{s.lastActiveAt}</Ltr> · IP: <Ltr>{s.ip}</Ltr>
                </span>
              </div>
              {editable && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="bg-danger-soft! text-danger!"
                  aria-label={`${t(`${k}.end`)} ${s.device}`}
                  onClick={() => onEnd(s)}
                >
                  {t(`${k}.end`)}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
