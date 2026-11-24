/**
 * مولّد PDF بسيط جدًا للمحاكاة (خط Helvetica، نص لاتيني وأرقام فقط) حتى يكتمل التنزيل فعليًا دون مكتبات.
 * يُستبدل بخدمة الـ Backend لاحقًا (كشف عربي كامل).
 */
const escapePdf = (text: string) => text.replace(/[\\()]/g, (c) => `\\${c}`);

export function buildSimplePdf(title: string, lines: string[]): Blob {
  const content = [
    'BT /F1 16 Tf 56 780 Td (' + escapePdf(title) + ') Tj ET',
    ...lines.map((line, i) => `BT /F1 11 Tf 56 ${744 - i * 20} Td (${escapePdf(line)}) Tj ET`),
  ].join('\n');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.forEach((o) => {
    pdf += `${String(o).padStart(10, '0')} 00000 n \n`;
  });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new Blob([pdf], { type: 'application/pdf' });
}
