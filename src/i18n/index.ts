import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import ar from '@/locales/ar/translation.json';
import en from '@/locales/en/translation.json';

export const LANGUAGES = {
  ar: { dir: 'rtl', label: 'العربية', shortLabel: 'AR' },
  en: { dir: 'ltr', label: 'English', shortLabel: 'EN' },
} as const;

export type Language = keyof typeof LANGUAGES;
export const DEFAULT_LANGUAGE: Language = 'ar';
export const LANGUAGE_STORAGE_KEY = 'reemlink-language';

export function isLanguage(value: unknown): value is Language {
  return typeof value === 'string' && value in LANGUAGES;
}

function readStoredLanguage(): Language {
  try {
    const v = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return isLanguage(v) ? v : DEFAULT_LANGUAGE;
  } catch {
    return DEFAULT_LANGUAGE;
  }
}

function applyToDocument(lang: Language) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.lang = lang;
  root.dir = LANGUAGES[lang].dir;
}

void i18n.use(initReactI18next).init({
  resources: { ar: { translation: ar }, en: { translation: en } },
  lng: readStoredLanguage(),
  fallbackLng: DEFAULT_LANGUAGE,
  supportedLngs: Object.keys(LANGUAGES),
  interpolation: { escapeValue: false },
  react: { useSuspense: false },
});

const initialLang = isLanguage(i18n.language) ? i18n.language : DEFAULT_LANGUAGE;
applyToDocument(initialLang);

i18n.on('languageChanged', (lng) => {
  if (!isLanguage(lng)) return;
  applyToDocument(lng);
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, lng);
  } catch {
    /* التخزين غير متاح: اللغة تبقى للجلسة الحالية فقط */
  }
});

export function getCurrentLanguage(): Language {
  const current = i18n.resolvedLanguage ?? i18n.language;
  return isLanguage(current) ? current : DEFAULT_LANGUAGE;
}

export async function changeLanguage(lang: Language): Promise<void> {
  if (!isLanguage(lang)) return;
  await i18n.changeLanguage(lang);
}

export default i18n;
