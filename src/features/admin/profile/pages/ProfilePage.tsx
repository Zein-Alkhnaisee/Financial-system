import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { Button, StatusBadge } from '@/ui';
import { PATHS } from '@/configs/paths';
import { PERM } from '@/configs/permissions';
import { getTwoFactorStatus } from '@/features/auth';
import { useAuthStore } from '@/store/authStore';
import type { DashboardOutletContext } from '@/layouts/DashboardLayout';
import { ChangePasswordDialog } from '../components/ChangePasswordDialog.tsx';
import { RegenerateBackupCodesDialog } from '../components/RegenerateBackupCodesDialog.tsx';
import { getProfileExtras } from '../services/profileApi.ts';

export const CHANGE_PASSWORD_ACTION = 'change-password';

const CARD = 'rounded-md border border-border bg-surface p-4 shadow-card sm:p-6';
const ROW_LABEL = 'text-sm/5.5 text-text-muted max-sm:mt-2 max-sm:first:mt-0';
const ROW_VALUE = 'min-w-0 break-words text-sm/5.5 font-medium text-text';

function Row({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <>
            <dt className={ROW_LABEL}>{label}</dt>
            <dd className={`m-0 ${ROW_VALUE}`}>{children}</dd>
        </>
    );
}

export function ProfilePage() {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const outlet = useOutletContext<DashboardOutletContext | null>();
    const [params, setParams] = useSearchParams();
    const { user, permissions, logout } = useAuthStore();
    const extras = getProfileExtras();
    const dialogOpen = params.get('action') === CHANGE_PASSWORD_ACTION;
    const [regenerateOpen, setRegenerateOpen] = useState(false);
    const email = user?.email ?? '';
    const twoFactor = useQuery({ queryKey: ['admin', 'two-factor-status', email], queryFn: () => getTwoFactorStatus(email), enabled: !!email, retry: false });

    const setDialog = (open: boolean) =>
        setParams(
            (prev) => {
                const next = new URLSearchParams(prev);
                if (open) next.set('action', CHANGE_PASSWORD_ACTION);
                else next.delete('action');
                return next;
            },
            { replace: !open },
        );

    const allPermissions = Object.values(PERM).every((p) => permissions.includes(p));
    const permissionsLabel = allPermissions ? 'كل الصلاحيات' : `${permissions.length} صلاحيات`;

    function onChanged() {
        logout();
        navigate(PATHS.admin.login, { replace: true, state: { notice: 'password-changed' } });
    }

    return (
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
            <section className={CARD} aria-label="الملف الشخصي">
                <div className="flex items-center gap-4">
                    <span className="inline-flex size-12 flex-none items-center justify-center rounded-full bg-primary-soft text-lg/7 font-semibold text-primary-text" aria-hidden="true">
                        {user?.name.trim().charAt(0)}
                    </span>
                    <div className="flex min-w-0 flex-col">
                        <h2 className="m-0 text-lg/7 font-semibold text-heading">{user?.name}</h2>
                        <span className="text-xs/5.5 text-text-muted">{[user?.roleLabel, extras.companyName].filter(Boolean).join(' · ')}</span>
                    </div>
                </div>
                <dl className="mt-6 mb-0 grid grid-cols-1 gap-y-0.5 sm:grid-cols-[7.5rem_minmax(0,1fr)] sm:gap-x-4 sm:gap-y-3">
                    <Row label="البريد الإلكتروني"><bdi dir="ltr">{user?.email}</bdi></Row>
                    <Row label="الهاتف"><bdi dir="ltr">{extras.phone}</bdi></Row>
                    <Row label="الصلاحيات">{permissionsLabel}</Row>
                    <Row label="آخر دخول"><bdi dir="ltr">{extras.lastLogin.device} · {extras.lastLogin.at}</bdi></Row>
                    <Row label="الجلسات المفتوحة">جلستان: {extras.openSessions.description}</Row>
                </dl>
                <p className="mt-6 mb-0 text-xs/5.5 text-text-muted">لتعديل الاسم أو البريد تواصل مع إدارة المنصة. بقية الأدمن يعدلها لهم السوبر أدمن.</p>
            </section>

            <section className={CARD} aria-label="الأمان">
                <h2 className="m-0 text-base/6 font-semibold text-heading">الأمان</h2>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-col">
                        <span className="text-sm/5.5 font-semibold text-heading">كلمة المرور</span>
                        <span className="text-xs/5.5 text-text-muted">آخر تغيير: <bdi dir="ltr">{extras.passwordChangedAt}</bdi></span>
                    </div>
                    <Button variant="secondary" onClick={() => setDialog(true)}>تغيير كلمة المرور</Button>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                    <div className="flex flex-col gap-1">
                        <span className="flex flex-wrap items-center gap-2 text-sm/5.5 font-semibold text-heading">
                            {t('twoFactor.profile.title')}
                            {twoFactor.data && (twoFactor.data.enabled
                                ? <StatusBadge status="active" label={t('twoFactor.profile.enabled')} />
                                : <StatusBadge status="closed" label={t('twoFactor.profile.disabled')} />)}
                        </span>
                        {twoFactor.data?.enabled && (
                            <span className="text-xs/5.5 text-text-muted">
                                {t('twoFactor.profile.summary', { count: twoFactor.data.backupCodesRemaining, total: twoFactor.data.backupCodesTotal, date: twoFactor.data.boundAt })}
                            </span>
                        )}
                    </div>
                    {twoFactor.data?.enabled && <Button variant="secondary" onClick={() => setRegenerateOpen(true)}>{t('twoFactor.profile.regenerate')}</Button>}
                    {twoFactor.data && !twoFactor.data.enabled && <Button variant="secondary" onClick={() => navigate(`${PATHS.admin.settings}?tab=two-factor`)}>{t('twoFactor.page.enable')}</Button>}
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                    <div className="flex flex-col">
                        <span className="text-sm/5.5 font-semibold text-heading">تسجيل الخروج</span>
                        <span className="text-xs/5.5 text-text-muted">من هذا الجهاز فقط. جلساتك الأخرى تبقى مفتوحة.</span>
                    </div>
                    <Button variant="ghost" onClick={() => outlet?.requestLogout()}>تسجيل الخروج</Button>
                </div>
            </section>

            <RegenerateBackupCodesDialog
                open={regenerateOpen}
                onCancel={() => setRegenerateOpen(false)}
                onRegenerated={() => void twoFactor.refetch()}
            />
            <ChangePasswordDialog open={dialogOpen} onCancel={() => setDialog(false)} onChanged={onChanged} />
        </div>
    );
}