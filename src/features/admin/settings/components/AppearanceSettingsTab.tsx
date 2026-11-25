import { Globe, Monitor, Moon, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/ui';
import { changeLanguage, getCurrentLanguage, LANGUAGES, type Language } from '@/i18n';

const CARD = 'flex flex-col gap-4 rounded-md border border-border bg-surface p-4 shadow-card sm:p-6';

export function AppearanceSettingsTab() {
  const { t } = useTranslation();
  const { theme, setTheme } = useTheme();
  const currentLang = getCurrentLanguage();

  const themeOptions = [
    {
      value: 'light' as const,
      label: t('theme.light'),
      desc: t('settings.appearance.lightDesc'),
      icon: Sun,
    },
    {
      value: 'dark' as const,
      label: t('theme.dark'),
      desc: t('settings.appearance.darkDesc'),
      icon: Moon,
    },
    {
      value: 'system' as const,
      label: t('settings.appearance.system'),
      desc: t('settings.appearance.systemDesc'),
      icon: Monitor,
    },
  ];

  const langOptions: Language[] = ['ar', 'en'];

  return (
    <div className="flex flex-col gap-5">
      <section className={CARD} aria-labelledby="settings-theme-title">
        <div className="flex flex-col gap-0.5">
          <h2 id="settings-theme-title" className="m-0 text-lg/7 font-semibold text-heading">
            {t('settings.appearance.themeTitle')}
          </h2>
          <p className="m-0 text-xs/5 text-text-muted">{t('settings.appearance.themeSubtitle')}</p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3" role="radiogroup" aria-label={t('settings.appearance.themeTitle')}>
          {themeOptions.map(({ value, label, desc, icon: Icon }) => {
            const active = theme === value;
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setTheme(value)}
                className={`flex cursor-pointer flex-col items-start gap-2 rounded-md border p-4 text-start transition-colors ${
                  active
                    ? 'border-primary bg-primary-soft text-heading'
                    : 'border-border bg-surface text-text hover:bg-surface-2'
                }`}
              >
                <span className="inline-flex size-9 items-center justify-center rounded-sm bg-surface-2 text-primary-text">
                  <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
                </span>
                <span className="text-sm/5 font-semibold text-heading">{label}</span>
                <span className="text-xs/4.5 text-text-muted">{desc}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className={CARD} aria-labelledby="settings-language-title">
        <div className="flex flex-col gap-0.5">
          <h2 id="settings-language-title" className="m-0 text-lg/7 font-semibold text-heading">
            {t('settings.appearance.languageTitle')}
          </h2>
          <p className="m-0 text-xs/5 text-text-muted">
            {t('settings.appearance.languageSubtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2" role="radiogroup" aria-label={t('settings.appearance.languageTitle')}>
          {langOptions.map((code) => {
            const active = currentLang === code;
            return (
              <button
                key={code}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => void changeLanguage(code)}
                className={`flex cursor-pointer items-center justify-between gap-3 rounded-md border px-4 py-3.5 text-start transition-colors ${
                  active
                    ? 'border-primary bg-primary-soft text-heading'
                    : 'border-border bg-surface text-text hover:bg-surface-2'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Globe size={18} strokeWidth={1.75} className="text-primary-text" aria-hidden="true" />
                  <span className="text-sm/5 font-semibold text-heading">{LANGUAGES[code].label}</span>
                </span>
                <span className="rounded-full bg-surface-2 px-2.5 py-0.5 text-xs font-medium text-text-muted">
                  {LANGUAGES[code].dir.toUpperCase()}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
