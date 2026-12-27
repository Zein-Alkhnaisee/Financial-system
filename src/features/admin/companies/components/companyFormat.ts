export const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

/** «21 نوفمبر 2026» */
export const longDate = (iso: string) => `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;
/** «18/12/2026» */
export const shortDate = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
export const clock = (iso: string) => iso.slice(11, 16);

export const companyCount = (n: number) => (n === 1 ? 'شركة واحدة' : n === 2 ? 'شركتان' : n % 100 >= 3 && n % 100 <= 10 ? `${n} شركات` : `${n} شركة`);

export const dayCount = (n: number) => (n < 1 ? 'أقل من يوم' : n === 1 ? 'يوم واحد' : n === 2 ? 'يومان' : n % 100 >= 3 && n % 100 <= 10 ? `${n} أيام` : n % 100 >= 11 ? `${n} يومًا` : `${n} يوم`);

export const ACTION_LABELS = { created: 'إنشاء الشركة', suspended: 'إيقاف الشركة', reactivated: 'إعادة التفعيل' } as const;
export const REQUEST_STATUS_LABELS = { queued: 'بانتظار التنفيذ', provisioning: 'قيد التنفيذ', completed: 'مكتمل', failed: 'متعذر', cancelled: 'ملغى' } as const;
