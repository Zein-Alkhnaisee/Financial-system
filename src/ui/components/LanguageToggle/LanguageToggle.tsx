import { Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { changeLanguage, isLanguage, type Language } from '@/i18n';
import { cx } from '../../lib/cx.ts';

export interface LanguageToggleProps {
  className?: string;
  /** 'sidebar' يلائم خلفية الشريط الجانبي الداكنة */
  tone?: 'default' | 'sidebar';
}

export function LanguageToggle({ className, tone = 'default' }: LanguageToggleProps) {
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
        tone === 'sidebar'
          ? 'group inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-sm border-0 bg-transparent px-3 text-xs font-semibold text-on-sidebar transition duration-200 hover:bg-sidebar-hover hover:text-[color:var(--nav-hover-text)] focus-visible:outline-on-sidebar active:scale-95'
          : 'inline-flex h-9.5 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-surface-2 px-3 text-xs font-semibold text-heading transition duration-200 hover:border-primary-text hover:bg-primary-soft hover:text-primary-text active:scale-95',
        className,
      )}
      aria-label={ariaLabel}
      title={ariaLabel}
      onClick={() => void changeLanguage(next)}
    >
      <Globe size={tone === 'sidebar' ? 16 : 15} strokeWidth={2} className={cx('shrink-0', tone === 'sidebar' ? 'text-on-sidebar-muted group-hover:text-[color:var(--nav-hover-text)]' : 'text-primary-text')} aria-hidden="true" />
      <span>{tone === 'sidebar' ? (next === 'en' ? 'English' : 'العربية') : next === 'en' ? 'EN' : 'عربي'}</span>
    </button>
  );
}
