import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { KeyRound, Laptop, LogOut, Mail, Monitor, ShieldCheck } from 'lucide-react';
import { Button, ConfirmDialog, StatusBadge, TextField } from '@/ui';
import { PATHS } from '@/configs/paths';
import { COMPANY_ADMIN_PERMISSIONS } from '@/configs/permissions';
import { getTwoFactorStatus } from '@/features/auth';
import { useAuthStore } from '@/store/authStore';
import type { DashboardOutletContext } from '@/layouts/DashboardLayout';
import { ChangePasswordDialog } from '../components/ChangePasswordDialog.tsx';
import { RegenerateBackupCodesDialog } from '../components/RegenerateBackupCodesDialog.tsx';
import { endSession, getProfileExtras, updateProfileName } from '../services/profileApi.ts';
import type { ProfileSession } from '../mocks/profile.mock.ts';

export const CHANGE_PASSWORD_ACTION = 'change-password';

const CARD = 'rounded-md border border-border bg-surface p-4 shadow-card sm:p-6';
const CARD_TITLE = 'm-0 text-base/6 font-semibold text-heading';
const TILE = 'flex flex-col gap-4 rounded-md border border-border bg-surface-2 p-4';

export function ProfilePage() {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const outlet = useOutletContext<DashboardOutletContext | null>();
    const [params, setParams] = useSearchParams();
    const { user, permissions, logout } = useAuthStore();
    const extras = getProfileExtras();
    const dialogOpen = params.get('action') === CHANGE_PASSWORD_ACTION;
    const [regenerateOpen, setRegenerateOpen] = useState(false);
    const [name, setName] = useState(user?.name ?? '');
    const [savingName, setSavingName] = useState(false);
    const [sessions, setSessions] = useState(extras.sessions);
    const [ending, setEnding] = useState<ProfileSession | null>(null);
    const [error, setError] = useState<string | null>(null);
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

    const allPermissions = COMPANY_ADMIN_PERMISSIONS.every((p) => permissions.includes(p));
    const roleSummary = `${user?.roleLabel ?? ''} — ${allPermissions ? 'صلاحيات كاملة' : `${permissions.length} صلاحيات`}`;
    const nameChanged = name.trim() !== '' && name.trim() !== user?.name;

    async function saveName(event: FormEvent) {
        event.preventDefault();
        if (!nameChanged || savingName) return;
        setSavingName(true);
        setError(null);
        try {
            await updateProfileName(name.trim());
            useAuthStore.setState((state) => ({ user: state.user && { ...state.user, name: name.trim() } }));
        } catch {
            setError('تعذّر حفظ الاسم. حاول مرة أخرى.');
        } finally {
            setSavingName(false);
        }
    }

    async function confirmEndSession() {
        if (!ending) return;
        setEnding(null);
        setError(null);
        try {
            await endSession(ending.id);
            setSessions((list) => list.filter((s) => s.id !== ending.id));
        } catch {
            setError('تعذّر إنهاء الجلسة. حاول مرة أخرى.');
        }
    }

    function onChanged() {
        logout();
        navigate(PATHS.admin.login, { replace: true, state: { notice: 'password-changed' } });
    }

    return (
        <div className="flex flex-col gap-5">
            {error && <p className="m-0 text-sm/5 text-danger" role="alert">{error}</p>}

            <section className={CARD} aria-label="الملف الشخصي">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
                    <div className="flex min-w-0 items-center gap-3">
                        <span className="inline-flex size-12 flex-none items-center justify-center rounded-full bg-primary text-lg/7 font-semibold text-on-primary" aria-hidden="true">
                            {user?.name.trim().charAt(0)}
                        </span>
                        <div className="flex min-w-0 flex-col">
                            <div className="flex flex-wrap items-center gap-2">
                                <h2 className="m-0 text-lg/7 font-semibold text-heading">{user?.name}</h2>
                                <span className="rounded-full bg-warning-soft px-2.5 py-0.5 text-xs/4.5 font-medium text-warning">{user?.roleLabel}</span>
                            </div>
                            <bdi dir="ltr" className="self-start truncate text-xs/5 text-text-muted">{user?.email}</bdi>
                        </div>
                    </div>
                    <Button variant="secondary" className="gap-2 rounded-full" onClick={() => navigate(PATHS.admin.changeEmail)}>
                        <Mail size={15} aria-hidden="true" />
                        تغيير البريد الإلكتروني
                    </Button>
                </div>
                <form onSubmit={saveName} noValidate className="mt-4 grid grid-cols-1 items-end gap-4 md:grid-cols-2">
                    <div className="flex items-end gap-2">
                        <div className="min-w-0 flex-1">
                            <TextField id="profile-name" label="الاسم الكامل" value={name} onChange={(e) => setName(e.target.value)} />
                        </div>
                        {nameChanged && <Button type="submit" className="h-10" loading={savingName}>حفظ</Button>}
                    </div>
                    <div className="flex flex-col gap-1">
                        <span className="text-sm/5 font-medium text-text">الدور الوظيفي (للقراءة فقط)</span>
                        <span className="flex min-h-10 items-center rounded-sm border border-border bg-surface-2 px-3 text-sm/5 text-text-muted">{roleSummary}</span>
                    </div>
                </form>
            </section>

            <section className={CARD} aria-label="الأمان">
                <h2 className={CARD_TITLE}>الأمان وكلمة المرور والتحقق الثنائي</h2>
                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className={TILE}>
                        <div className="flex items-start justify-between gap-3">
                            <div className="flex gap-2">
                                <KeyRound size={18} className="mt-0.5 flex-none text-primary-text" aria-hidden="true" />
                                <div className="flex flex-col">
                                    <span className="text-sm/5.5 font-semibold text-heading">كلمة المرور</span>
                                    <span className="text-xs/5 text-text-muted">آخر تحديث: <bdi dir="ltr">{extras.passwordChangedAt}</bdi></span>
                                </div>
                            </div>
                            <StatusBadge status="active" label={extras.passwordStrength} />
                        </div>
                        <Button variant="secondary" className="mt-auto self-start rounded-full" onClick={() => setDialog(true)}>تحديث كلمة المرور</Button>
                    </div>

                    <div className={TILE}>
                        <div className="flex items-start justify-between gap-3">
                            <div className="flex gap-2">
                                <ShieldCheck size={18} className="mt-0.5 flex-none text-success" aria-hidden="true" />
                                <div className="flex flex-col">
                                    <span className="text-sm/5.5 font-semibold text-heading">التحقق بخطوتين (2FA)</span>
                                    {twoFactor.data && (
                                        <span className="text-xs/5 text-text-muted">
                                            {twoFactor.data.enabled
                                                ? t('twoFactor.profile.summary', { count: twoFactor.data.backupCodesRemaining, total: twoFactor.data.backupCodesTotal, date: twoFactor.data.boundAt })
                                                : t('twoFactor.profile.disabled')}
                                        </span>
                                    )}
                                </div>
                            </div>
                            {twoFactor.data && (twoFactor.data.enabled
                                ? <StatusBadge status="active" label={t('twoFactor.profile.enabled')} />
                                : <StatusBadge status="closed" label={t('twoFactor.profile.disabled')} />)}
                        </div>
                        <div className="mt-auto flex flex-wrap gap-2">
                            {twoFactor.data?.enabled && (
                                <>
                                    <Button variant="secondary" className="rounded-full" onClick={() => setRegenerateOpen(true)}>عرض رموز الاسترداد</Button>
                                    <Button variant="secondary" className="rounded-full text-primary-text" onClick={() => navigate(`${PATHS.admin.settings}?tab=two-factor`)}>إعادة ربط التطبيق</Button>
                                </>
                            )}
                            {twoFactor.data && !twoFactor.data.enabled && (
                                <Button variant="secondary" className="rounded-full" onClick={() => navigate(`${PATHS.admin.settings}?tab=two-factor`)}>{t('twoFactor.page.enable')}</Button>
                            )}
                        </div>
                    </div>
                </div>
            </section>

            <section className={CARD} aria-label="الجلسات النشطة">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-col">
                        <h2 className={CARD_TITLE}>الجلسات النشطة</h2>
                        <span className="text-xs/5 text-text-muted">الأجهزة المتصلة حاليًا بحسابك الإداري</span>
                    </div>
                    <Button variant="danger" className="gap-2 rounded-full bg-danger-soft" onClick={() => outlet?.requestLogout()}>
                        <LogOut size={15} aria-hidden="true" />
                        تسجيل الخروج
                    </Button>
                </div>
                <ul className="m-0 mt-4 list-none divide-y divide-border rounded-md border border-border p-0">
                    {sessions.map((session) => {
                        const Icon = session.current ? Monitor : Laptop;
                        return (
                            <li key={session.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                                <div className="flex min-w-0 gap-3">
                                    <Icon size={18} className={`mt-0.5 flex-none ${session.current ? 'text-primary-text' : 'text-text-muted'}`} aria-hidden="true" />
                                    <div className="flex min-w-0 flex-col">
                                        <bdi dir="ltr" className="self-start text-sm/5.5 font-medium text-heading">{session.device}</bdi>
                                        <span className="text-xs/5 text-text-muted">IP <bdi dir="ltr">{session.ip}</bdi> · {session.lastActive}</span>
                                    </div>
                                </div>
                                {session.current
                                    ? <StatusBadge status="active" label="الجلسة الحالية" />
                                    : <Button variant="secondary" size="sm" className="rounded-full text-danger" onClick={() => setEnding(session)}>إنهاء الجلسة</Button>}
                            </li>
                        );
                    })}
                </ul>
            </section>

            <RegenerateBackupCodesDialog
                open={regenerateOpen}
                onCancel={() => setRegenerateOpen(false)}
                onRegenerated={() => void twoFactor.refetch()}
            />
            <ChangePasswordDialog open={dialogOpen} onCancel={() => setDialog(false)} onChanged={onChanged} />
            <ConfirmDialog
                open={ending !== null}
                id="end-session"
                title="إنهاء الجلسة؟"
                confirmLabel="إنهاء"
                cancelLabel="إلغاء"
                onCancel={() => setEnding(null)}
                onConfirm={() => void confirmEndSession()}
            >
                سيتم تسجيل خروج <bdi dir="ltr">{ending?.device}</bdi> فورًا.
            </ConfirmDialog>
        </div>
    );
}
