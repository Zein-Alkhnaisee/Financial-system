import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FormDialog } from '@/ui';
import { AuthApiError, BackupCodesPanel, OtpField, isValidTotpCode, regenerateBackupCodes } from '@/features/auth';
import { useAuthStore } from '@/store/authStore';

interface Props {
    open: boolean;
    onCancel: () => void;
    /** عند نجاح التوليد (الأكواد القديمة بطلت فعليًا من هذه اللحظة) */
    onRegenerated: () => void;
}

function Dialog({ onCancel, onRegenerated }: Omit<Props, 'open'>) {
    const { t } = useTranslation();
    const email = useAuthStore((state) => state.user?.email);
    const [code, setCode] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [serverError, setServerError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [codes, setCodes] = useState<string[] | null>(null);

    async function onSubmit() {
        setServerError(null);
        if (!isValidTotpCode(code)) {
            setError(t('twoFactor.errors.codeFormat'));
            return;
        }
        setError(null);
        setLoading(true);
        try {
            const next = await regenerateBackupCodes(code, email);
            setCodes(next);
            onRegenerated();
        } catch (e) {
            if (e instanceof AuthApiError && e.code === 'invalid-code') setError(t('twoFactor.errors.invalidCode'));
            else setServerError(t('twoFactor.errors.generic'));
        } finally {
            setLoading(false);
        }
    }

    if (codes) {
        return (
            <FormDialog
                open
                id="regenerated-backup-codes"
                title={t('twoFactor.regenerate.resultTitle')}
                description={t('twoFactor.regenerate.resultDescription')}
                submitLabel={t('twoFactor.regenerate.saved')}
                cancelLabel={t('common.cancel')}
                onSubmit={onCancel}
                onCancel={onCancel}
            >
                <BackupCodesPanel codes={codes} variant="muted" />
            </FormDialog>
        );
    }

    return (
        <FormDialog
            open
            id="regenerate-backup-codes"
            title={t('twoFactor.regenerate.title')}
            description={t('twoFactor.regenerate.description')}
            error={serverError}
            submitLabel={t('twoFactor.regenerate.submit')}
            cancelLabel={t('common.cancel')}
            loading={loading}
            onSubmit={onSubmit}
            onCancel={onCancel}
        >
            <OtpField id="regenerate-code" label={t('twoFactor.regenerate.label')} hint={t('twoFactor.regenerate.hint')} value={code} onChange={setCode} error={error ?? undefined} />
        </FormDialog>
    );
}

export function RegenerateBackupCodesDialog({ open, onCancel, onRegenerated }: Props) {
    return open ? <Dialog onCancel={onCancel} onRegenerated={onRegenerated} /> : null;
}
