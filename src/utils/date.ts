const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

/** «الأحد 22 نوفمبر 2026» بأرقام غربية */
export function formatLongDate(date: Date): string {
  return `${DAYS[date.getDay()]} ${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

/** «2026-11-21» ← «21-11-2026» (تقسيم نص، دون Date حتى لا يتأثر بالمنطقة الزمنية) */
export function isoToDMY(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}-${m}-${y}`;
}

/** «تنتهي خلال 6 ساعات» بصيغة العدد العربية الصحيحة */
export function hoursLabel(hours: number): string {
  if (hours === 1) return 'ساعة';
  if (hours === 2) return 'ساعتين';
  return `${hours} ${hours >= 3 && hours <= 10 ? 'ساعات' : 'ساعة'}`;
}
