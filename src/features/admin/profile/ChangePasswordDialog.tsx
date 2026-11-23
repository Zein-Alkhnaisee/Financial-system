import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { FormDialog, TextField } from '@/design-system';
import { AuthApiError } from '../auth/adminAuthApi.ts';
import { AUTH_NOTICES } from '../auth/authNotices.ts';
import { changePassword } from './profileApi.ts';
import { CHANGE_PASSWORD_HINT, WRONG_CURRENT_PASSWORD, changePasswordSchema, type ChangePasswordValues } from './schemas.ts';

interface Props {
    open: boolean;
    onCancel: () => void;
    onChanged: () => void;
}

function Form({ onCancel, onChanged }: Omit<Props, 'open'>) {
    const [serverError, setServerError] = useState<string | null>(null);
    const { control, handleSubmit, setError, formState: { isSubmitting } } = useForm<ChangePasswordValues>({
        resolver: zodResolver(changePasswordSchema),
        defaultValues: { current: '', password: '', confirm: '' },
    });

    async function onSubmit(values: ChangePasswordValues) {
        setServerError(null);
        try {
            await changePassword(values.current, values.password);
            onChanged();
        } catch (error) {
            if (error instanceof AuthApiError && error.code === 'invalid-credentials') {
                setError('current', { message: WRONG_CURRENT_PASSWORD });
            } else {
                setServerError(AUTH_NOTICES.unknown.title);
            }
        }
    }

    const field = (name: keyof ChangePasswordValues, label: string, autoComplete: string, hint?: string) => (
        <Controller name={name} control={control} render={({ field: f, fieldState }) => (
            <TextField id={`cp-${name}`} name={name} label={label} type="password" dir="ltr" autoComplete={autoComplete} hint={hint} value={f.value} onChange={f.onChange} error={fieldState.error?.message} />
        )} />
    );

    return (
        <FormDialog
            open
            id="change-password"
            title="تغيير كلمة المرور"
            description="بعد الحفظ تُغلق كل جلساتك ومنها هذه، وتدخل من جديد بكلمة المرور الجديدة."
            error={serverError}
            submitLabel="حفظ كلمة المرور"
            cancelLabel="إلغاء"
            loading={isSubmitting}
            onSubmit={handleSubmit(onSubmit)}
            onCancel={onCancel}
        >
            {field('current', 'كلمة المرور الحالية', 'current-password')}
            {field('password', 'كلمة المرور الجديدة', 'new-password', CHANGE_PASSWORD_HINT)}
            {field('confirm', 'تأكيد كلمة المرور الجديدة', 'new-password')}
        </FormDialog>
    );
}

export function ChangePasswordDialog({ open, onCancel, onChanged }: Props) {
    return open ? <Form onCancel={onCancel} onChanged={onChanged} /> : null;
}