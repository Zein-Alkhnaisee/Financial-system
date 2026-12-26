/** يحوّل صفوفًا إلى CSV (UTF-8 مع BOM ليفتحه Excel بالعربية صحيحًا) */
export function toCsv(rows: ReadonlyArray<ReadonlyArray<string>>): string {
  const esc = (cell: string) => (/[",\n]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell);
  return '\uFEFF' + rows.map((r) => r.map(esc).join(',')).join('\r\n');
}

export function downloadCsv(filename: string, rows: ReadonlyArray<ReadonlyArray<string>>) {
  const url = URL.createObjectURL(new Blob([toCsv(rows)], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
