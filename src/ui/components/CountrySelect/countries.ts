/** الدول المدعومة في حقول الهاتف: رمز ISO ورمز الاتصال. الاسم يُترجم تلقائيًا عبر Intl.DisplayNames */
export interface CountryOption {
  iso: string;
  dial: string;
}

export const COUNTRIES: readonly CountryOption[] = [
  // بلاد الشام والخليج والعالم العربي
  { iso: 'SY', dial: '+963' },
  { iso: 'LB', dial: '+961' },
  { iso: 'JO', dial: '+962' },
  { iso: 'PS', dial: '+970' },
  { iso: 'IQ', dial: '+964' },
  { iso: 'SA', dial: '+966' },
  { iso: 'AE', dial: '+971' },
  { iso: 'QA', dial: '+974' },
  { iso: 'KW', dial: '+965' },
  { iso: 'BH', dial: '+973' },
  { iso: 'OM', dial: '+968' },
  { iso: 'YE', dial: '+967' },
  { iso: 'EG', dial: '+20' },
  { iso: 'LY', dial: '+218' },
  { iso: 'TN', dial: '+216' },
  { iso: 'DZ', dial: '+213' },
  { iso: 'MA', dial: '+212' },
  { iso: 'SD', dial: '+249' },
  // تركيا وأوروبا
  { iso: 'TR', dial: '+90' },
  { iso: 'DE', dial: '+49' },
  { iso: 'NL', dial: '+31' },
  { iso: 'SE', dial: '+46' },
  { iso: 'FR', dial: '+33' },
  { iso: 'GB', dial: '+44' },
  { iso: 'IT', dial: '+39' },
  { iso: 'ES', dial: '+34' },
  { iso: 'AT', dial: '+43' },
  { iso: 'BE', dial: '+32' },
  { iso: 'CH', dial: '+41' },
  { iso: 'NO', dial: '+47' },
  { iso: 'DK', dial: '+45' },
  { iso: 'GR', dial: '+30' },
  { iso: 'CY', dial: '+357' },
  { iso: 'PL', dial: '+48' },
  { iso: 'RO', dial: '+40' },
  // أمريكا الشمالية وأستراليا وآسيا
  { iso: 'US', dial: '+1' },
  { iso: 'CA', dial: '+1' },
  { iso: 'AU', dial: '+61' },
  { iso: 'MY', dial: '+60' },
  { iso: 'IN', dial: '+91' },
  { iso: 'CN', dial: '+86' },
  { iso: 'JP', dial: '+81' },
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
