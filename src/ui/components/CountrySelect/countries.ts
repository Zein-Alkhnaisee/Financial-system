/** الدول المدعومة في حقول الهاتف: رمز ISO ورمز الاتصال. الاسم يُترجم تلقائيًا عبر Intl.DisplayNames */
export interface CountryOption {
  iso: string;
  dial: string;
}

export const COUNTRIES: readonly CountryOption[] = [
  { iso: 'SY', dial: '+963' },
  { iso: 'LB', dial: '+961' },
  { iso: 'JO', dial: '+962' },
  { iso: 'SA', dial: '+966' },
  { iso: 'AE', dial: '+971' },
  { iso: 'QA', dial: '+974' },
  { iso: 'KW', dial: '+965' },
  { iso: 'BH', dial: '+973' },
  { iso: 'EG', dial: '+20' },
  { iso: 'TR', dial: '+90' },
  { iso: 'DE', dial: '+49' },
  { iso: 'NL', dial: '+31' },
  { iso: 'SE', dial: '+46' },
  { iso: 'GB', dial: '+44' },
  { iso: 'US', dial: '+1' },
];

export function findByIso(iso: string | undefined): CountryOption | undefined {
  return COUNTRIES.find((c) => c.iso === iso);
}

export function findByDial(dial: string | undefined): CountryOption | undefined {
  return COUNTRIES.find((c) => c.dial === dial);
}

const nameCache = new Map<string, Intl.DisplayNames | null>();

/** اسم الدولة بلغة الواجهة الحالية */
export function countryName(iso: string, locale: string): string {
  if (!nameCache.has(locale)) {
    try {
      nameCache.set(locale, new Intl.DisplayNames([locale], { type: 'region' }));
    } catch {
      nameCache.set(locale, null);
    }
  }
  return nameCache.get(locale)?.of(iso) ?? iso;
}
