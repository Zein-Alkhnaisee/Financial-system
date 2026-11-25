import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import { Alert, Button, StatusBadge } from '@/ui';
import { AsyncState } from '@/components';
import { TwoFactorSetup, getTwoFactorStatus, startTwoFactorSetup } from '@/features/auth';
import { useAuthStore } from '@/store/authStore';
import { DisableTwoFactorDialog } from '../components/DisableTwoFactorDialog.tsx';
import { RegenerateBackupCodesDialog } from '../components/RegenerateBackupCodesDialog.tsx';

const CARD = 'rounded-md border border-border bg-surface p-4 shadow-card sm:p-6';

type Notice = 'enabled' | 'disabled' | null;

/** إدارة التحقق الثنائي (اختياري): الحالة، التفعيل، الأكواد الاحتياطية، التعطيل. متاحة سواء كان مفعّلًا أم لا */
export function TwoFactorPage() {
    const { t } = useTranslation();
    const location = useLocation();
    const queryClient = useQueryClient();
    const email = useAuthStore((state) => state.user?.email ?? '');
    const queryKey = ['admin', 'two-factor-status', email];
    const status = useQuery({ queryKey, queryFn: () => getTwoFactorStatus(email), enabled: !!email, retry: false });

    // التحدّي المؤقت للربط يبقى في ذاكرة الصفحة فقط (نتيجة الـ mutation)
    const start = useMutation({ mutationFn: () => startTwoFactorSetup(email) });
    const setupChallengeId = start.data ?? null;
    const [regenerateOpen, setRegenerateOpen] = useState(false);
    const [disableOpen, setDisableOpen] = useState(false);
    const [notice, setNotice] = useState<Notice>(null);

    // «فعّل الآن» من التوصية تبدأ الربط تلقائيًا مرة واحدة. إن كان مفعّلًا مسبقًا لا يحدث شيء
    const autoStarted = useRef(false);
    const wantsAutoStart = (location.state as { startTwoFactorSetup?: boolean } | null)?.startTwoFactorSetup === true;
    const canAutoStart = wantsAutoStart && !!status.data && !status.data.enabled;
    useEffect(() => {
        if (canAutoStart && !autoStarted.current) {
            autoStarted.current = true;
            start.mutate();
        }
    }, [canAutoStart, start]);

    function beginSetup() {
        setNotice(null);
        start.mutate();
    }

    const refresh = () => queryClient.invalidateQueries({ queryKey });

    return (
        <div className="mx-auto flex w-full max-w-[640px] flex-col gap-4">
            {notice && <Alert tone="success">{t(`twoFactor.page.notice.${notice}`)}</Alert>}
            <section className={CARD} aria-label={t('twoFactor.profile.title')}>
                <AsyncState
                    isLoading={status.isLoading}
                    isError={status.isError}
                    isEmpty={false}
                    onRetry={() => void status.refetch()}
                    errorTitle={t('twoFactor.page.loadError')}
                    errorMessage={t('twoFactor.setup.loadErrorBody')}
                >
                    {status.data && setupChallengeId && (
                        <TwoFactorSetup
                            key={setupChallengeId}
                            email={email}
                            challengeId={setupChallengeId}
                            onCancel={() => start.reset()}
                            onComplete={() => {
                                start.reset();
                                setNotice('enabled');
                                void refresh();
                            }}
                        />
                    )}
                    {status.data && !setupChallengeId && !status.data.enabled && (
                        <div className="flex flex-col gap-4">
                            <div className="flex flex-col gap-2">
                                <span className="flex flex-wrap items-center gap-2 text-base/6 font-semibold text-heading">
                                    {t('twoFactor.profile.title')}
                                    <StatusBadge status="closed" label={t('twoFactor.profile.disabled')} />
                                </span>
                                <p className="m-0 text-sm/5.5 text-text-muted">{t('twoFactor.page.disabledBody')}</p>
                            </div>
                            {start.isError && <p className="m-0 text-xs/4.5 text-danger" role="alert">{t('twoFactor.errors.generic')}</p>}
                            <div>
                                <Button loading={start.isPending} loadingText={t('twoFactor.page.starting')} onClick={beginSetup}>
                                    {t('twoFactor.page.enable')}
                                </Button>
                            </div>
                        </div>
                    )}
                    {status.data && !setupChallengeId && status.data.enabled && (
                        <div className="flex flex-col gap-4">
                            <div className="flex flex-col gap-1">
                                <span className="flex flex-wrap items-center gap-2 text-base/6 font-semibold text-heading">
                                    {t('twoFactor.profile.title')}
                                    <StatusBadge status="active" label={t('twoFactor.profile.enabled')} />
                                </span>
                                <span className="text-xs/5.5 text-text-muted">
                                    {t('twoFactor.profile.summary', { count: status.data.backupCodesRemaining, total: status.data.backupCodesTotal, date: status.data.boundAt })}
                                </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
                                <Button variant="secondary" onClick={() => setRegenerateOpen(true)}>{t('twoFactor.profile.regenerate')}</Button>
                                <Button variant="danger" onClick={() => setDisableOpen(true)}>{t('twoFactor.page.disable')}</Button>
                            </div>
                        </div>
                    )}
                </AsyncState>
            </section>

            <RegenerateBackupCodesDialog open={regenerateOpen} onCancel={() => setRegenerateOpen(false)} onRegenerated={() => void refresh()} />
            <DisableTwoFactorDialog
                open={disableOpen}
                email={email}
                onCancel={() => setDisableOpen(false)}
                onDisabled={() => {
                    setDisableOpen(false);
                    setNotice('disabled');
                    void refresh();
                }}
            />
        </div>
    );
}
