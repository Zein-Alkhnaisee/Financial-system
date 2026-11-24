/** ألوان شرائح أكبر 5 مساهمين في مخطط التوزّع (متطابقة مع التصميم المرجعي) */
export const TOP_SLICE_COLORS = [
  '#2575D6',
  '#E06B34',
  '#1BA672',
  '#E69F00',
  '#DC75A3',
] as const;

export const OTHERS_SLICE_COLOR = 'color-mix(in srgb, var(--text-muted) 38%, var(--surface-2))';

export function chartSliceColor(colorIndex: number | null): string {
  if (colorIndex == null || colorIndex < 0 || colorIndex >= TOP_SLICE_COLORS.length) {
    return OTHERS_SLICE_COLOR;
  }
  return TOP_SLICE_COLORS[colorIndex];
}
