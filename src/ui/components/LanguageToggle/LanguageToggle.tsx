import { Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { changeLanguage, isLanguage, type Language } from '@/i18n';
import { cx } from '../../lib/cx.ts';

export interface LanguageToggleProps {
  className?: string;
}

export function LanguageToggle({ className }: LanguageToggleProps) {
  const { i18n, t } = useTranslation();
  const current: Language = isLanguage(i18n.resolvedLanguage ?? i18n.language)
    ? ((i18n.resolvedLanguage ?? i18n.language) as Language)
    : 'ar';
  const next: Language = current === 'ar' ? 'en' : 'ar';
  const ariaLabel = next === 'en' ? t('common.switchToEn') : t('common.switchToAr');

  return (
    <button
      type="button"
      className={cx(
        'inline-flex h-9.5 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-surface-2 px-3 text-xs font-semibold text-heading transition duration-200 hover:border-primary-text hover:bg-primary-soft hover:text-primary-text active:scale-95',
        className,
      )}
      aria-label={ariaLabel}
      title={ariaLabel}
      onClick={() => void changeLanguage(next)}
    >
      <Globe size={15} strokeWidth={2} className="shrink-0 text-primary-text" aria-hidden="true" />
      <span>{next === 'en' ? 'EN' : 'عربي'}</span>
    </button>
  );
}
