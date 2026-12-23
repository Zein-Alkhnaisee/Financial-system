const pad = (n: number) => String(n).padStart(2, '0');

/** وقت UTC من الـ API → «YYYY-MM-DD HH:mm» بتوقيت الجهاز، كما تعرضه الشاشات */
export function toStamp(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function toDateOnly(iso: string | null | undefined): string {
  return toStamp(iso).slice(0, 10);
}

/** «+963 0944 123 456» ← «+963944123456» (E.164 كما يطلب الـ API). الصيغة الداخلة: المقدمة ثم مسافة ثم الرقم المحلي */
export function toE164(phone: string): string {
  const [dial, ...rest] = phone.trim().split(/\s+/);
  if (!rest.length) return dial.replace(/(?!^\+)\D/g, '');
  return `+${dial.replace(/\D/g, '')}${rest.join('').replace(/\D/g, '').replace(/^0+/, '')}`;
}
