import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FormDialog } from '@/ui';
import { AuthApiError, OtpField, disableTwoFactor, isValidTotpCode } from '@/features/auth';

interface Props {
    open: boolean;
    email: string;
    onCancel: () => void;
    /** عند نجاح التعطيل (الربط والأكواد الاحتياطية توقفت فعليًا من هذه اللحظة) */
    onDisabled: () => void;
}

function Dialog({ email, onCancel, onDisabled }: Omit<Props, 'open'>) {
    const { t } = useTranslation();
    const [code, setCode] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [serverError, setServerError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    async function onSubmit() {
        setServerError(null);
        if (!isValidTotpCode(code)) {
            setError(t('twoFactor.errors.codeFormat'));
            return;
        }
        setError(null);
        setLoading(true);
        try {
            await disableTwoFactor(email, code);
            onDisabled();
        } catch (e) {
            if (e instanceof AuthApiError && e.code === 'invalid-code') setError(t('twoFactor.errors.invalidCode'));
            else setServerError(t('twoFactor.errors.generic'));
        } finally {
            setLoading(false);
        }
    }

    return (
        <FormDialog
            open
            id="disable-two-factor"
            title={t('twoFactor.disable.title')}
            description={t('twoFactor.disable.description')}
            error={serverError}
            submitLabel={t('twoFactor.disable.submit')}
            cancelLabel={t('common.cancel')}
            loading={loading}
            onSubmit={onSubmit}
            onCancel={onCancel}
        >
            <OtpField id="disable-code" label={t('twoFactor.disable.label')} hint={t('twoFactor.disable.hint')} value={code} onChange={setCode} error={error ?? undefined} />
        </FormDialog>
    );
}

export function DisableTwoFactorDialog({ open, email, onCancel, onDisabled }: Props) {
    return open ? <Dialog email={email} onCancel={onCancel} onDisabled={onDisabled} /> : null;
}
