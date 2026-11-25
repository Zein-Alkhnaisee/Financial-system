import type { FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Lock } from 'lucide-react';
import { Button, PhoneInput } from '@/ui';
import { AUTH_FIELDS, AUTH_HEAD, AUTH_SUBMIT, AUTH_SUBTITLE, AUTH_TITLE } from '@/layouts/AuthLayout';

interface Props {
  dial: string;
  onDialChange: (dial: string) => void;
  phone: string;
  onPhoneChange: (phone: string) => void;
  error?: string;
  loading: boolean;
  onSubmit: () => void;
}

/** الخطوة الأولى لدخول المساهم: رقم الهاتف المسجّل، ثم إرسال الرمز عبر واتساب */
export function ShareholderPhoneStep({ dial, onDialChange, phone, onPhoneChange, error, loading, onSubmit }: Props) {
  const { t } = useTranslation();

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!loading) onSubmit();
  }

  return (
    <>
      <div className={AUTH_HEAD}>
        <h1 className={AUTH_TITLE}>{t('shareholderAuth.phone.title')}</h1>
        <p className={AUTH_SUBTITLE}>{t('shareholderAuth.phone.subtitle')}</p>
      </div>
      <form onSubmit={handleSubmit} noValidate className={AUTH_FIELDS}>
        <PhoneInput
          id="shareholder-phone"
          label={t('shareholderAuth.phone.label')}
          countryCode={dial}
          onCountryChange={(e) => onDialChange(e.target.value)}
          value={phone}
          onChange={(e) => onPhoneChange(e.target.value)}
          error={error}
        />
        <Button type="submit" className={AUTH_SUBMIT} loading={loading} loadingText={t('shareholderAuth.phone.submitting')}>
          {t('shareholderAuth.phone.submit')}
        </Button>
      </form>
      <p className="mt-4 mb-0 flex items-center justify-center gap-1.5 text-xs/4.5 text-text-muted">
        <Lock size={14} strokeWidth={1.5} className="flex-none" aria-hidden="true" />
        {t('shareholderAuth.phone.footnote')}
      </p>
    </>
  );
}
