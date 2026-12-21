import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Amount, cx } from '@/ui';
import { currencyLabel } from '@/utils';
import type { CapitalAnalysisSummary } from '../types/capitalAnalysis.types.ts';
import { chartSliceColor } from './chartPalette.ts';

interface CapitalDonutChartProps {
  summary: CapitalAnalysisSummary;
}

const SIZE = 220;
const CX = SIZE / 2;
const CY = SIZE / 2;
const OUTER_R = 96;
const INNER_R = 62;

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function donutArcPath(startAngle: number, endAngle: number): string {
  const sweep = endAngle - startAngle;
  const largeArc = sweep > 180 ? 1 : 0;
  const outerStart = polarToCartesian(CX, CY, OUTER_R, startAngle);
  const outerEnd = polarToCartesian(CX, CY, OUTER_R, endAngle);
  const innerEnd = polarToCartesian(CX, CY, INNER_R, endAngle);
  const innerStart = polarToCartesian(CX, CY, INNER_R, startAngle);
  return [
    `M ${outerStart.x.toFixed(3)} ${outerStart.y.toFixed(3)}`,
    `A ${OUTER_R} ${OUTER_R} 0 ${largeArc} 1 ${outerEnd.x.toFixed(3)} ${outerEnd.y.toFixed(3)}`,
    `L ${innerEnd.x.toFixed(3)} ${innerEnd.y.toFixed(3)}`,
    `A ${INNER_R} ${INNER_R} 0 ${largeArc} 0 ${innerStart.x.toFixed(3)} ${innerStart.y.toFixed(3)}`,
    'Z',
  ].join(' ');
}

function buildSegments(slices: CapitalAnalysisSummary['slices']) {
  const totalBp = slices.reduce((acc, slice) => acc + slice.basisPoints, 0);
  const result: Array<{
    slice: CapitalAnalysisSummary['slices'][number];
    startAngle: number;
    endAngle: number;
    sweep: number;
  }> = [];
  let angle = 0;
  for (const slice of slices) {
    const sweep = totalBp > 0 ? (slice.basisPoints / totalBp) * 360 : 0;
    result.push({ slice, startAngle: angle, endAngle: angle + sweep, sweep });
    angle += sweep;
  }
  return result;
}

export function CapitalDonutChart({ summary }: CapitalDonutChartProps) {
  const { t } = useTranslation();
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const currencyName = currencyLabel(summary.currency);
  const segments = buildSegments(summary.slices);
  const activeSlice = hoveredKey ? summary.slices.find((s) => s.key === hoveredKey) ?? null : null;
  const activeLabel = activeSlice
    ? (activeSlice.isOthers
      ? t('capitalAnalysis.donut.others', { count: activeSlice.othersCount ?? 0 })
      : activeSlice.label)
    : null;

  return (
    <section
      className="flex min-w-0 flex-col gap-5 rounded-md border border-border bg-surface p-4 shadow-card sm:p-6"
      aria-labelledby="capital-donut-title"
    >
      <div className="flex flex-col gap-0.5">
        <h2 id="capital-donut-title" className="m-0 text-lg/7 font-semibold text-heading">
          {t('capitalAnalysis.donut.title')}
        </h2>
        <p className="m-0 text-xs/5 text-text-muted">
          {summary.hasOthersSlice
            ? t('capitalAnalysis.donut.subtitleTopFive')
            : t('capitalAnalysis.donut.subtitleAll')}
        </p>
      </div>

      <div className="relative mx-auto flex size-44 items-center justify-center sm:size-52">
        <svg
          key={summary.currency}
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          className="size-full overflow-visible animate-donut-enter"
          role="img"
          aria-label={t('capitalAnalysis.donut.ariaLabel', { currency: currencyName })}
        >
          {segments.length === 1 ? (
            <circle
              cx={CX}
              cy={CY}
              r={(OUTER_R + INNER_R) / 2}
              fill="none"
              stroke={chartSliceColor(segments[0].slice.colorIndex)}
              strokeWidth={OUTER_R - INNER_R}
            />
          ) : (
            segments.map(({ slice, startAngle, endAngle, sweep }) => {
              if (sweep <= 0) return null;
              const safeEnd = sweep >= 359.99 ? startAngle + 359.99 : endAngle;
              const isHovered = hoveredKey === slice.key;
              const isDimmed = hoveredKey !== null && !isHovered;
              return (
                <path
                  key={slice.key}
                  d={donutArcPath(startAngle, safeEnd)}
                  fill={chartSliceColor(slice.colorIndex)}
                  stroke="var(--surface)"
                  strokeWidth={2}
                  onMouseEnter={() => setHoveredKey(slice.key)}
                  onMouseLeave={() => setHoveredKey(null)}
                  className={cx(
                    'origin-center cursor-pointer transition-[transform,opacity] duration-(--duration-base) ease-out',
                    isHovered && 'scale-[1.035]',
                    isDimmed && 'opacity-55',
                  )}
                />
              );
            })
          )}
        </svg>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-5 text-center">
          {activeSlice ? (
            <div key={activeSlice.key} className="flex max-w-full flex-col items-center animate-reveal-num">
              <span className="max-w-full truncate text-xs/4.5 text-text-muted">{activeLabel}</span>
              <bdi dir="ltr" className="mt-0.5 text-xl/7 font-semibold text-heading tabular-nums">
                {activeSlice.sharePercentText}
              </bdi>
              <span className="text-xs/4.5 text-text-muted">{currencyName}</span>
            </div>
          ) : (
            <div key="total" className="flex flex-col items-center animate-reveal-num">
              <span className="text-xs/4.5 text-text-muted">{t('capitalAnalysis.donut.centerTotal')}</span>
              <Amount
                value={summary.totalCapital}
                tone="heading"
                size="lg"
                animate
                className="mt-0.5"
              />
              <span className="text-xs/4.5 text-text-muted">{currencyName}</span>
            </div>
          )}
        </div>
      </div>

      <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
        {summary.slices.map((slice) => {
          const label = slice.isOthers
            ? t('capitalAnalysis.donut.others', { count: slice.othersCount ?? 0 })
            : slice.label;
          const isHovered = hoveredKey === slice.key;
          const isDimmed = hoveredKey !== null && !isHovered;
          const barWidth = Math.min(100, Math.max(2, (slice.basisPoints / 100) * (slice.isOthers ? 1 : 5)));
          const color = chartSliceColor(slice.colorIndex);
          return (
            <li
              key={slice.key}
              onMouseEnter={() => setHoveredKey(slice.key)}
              onMouseLeave={() => setHoveredKey(null)}
              className={cx(
                'flex cursor-default flex-col gap-1.5 rounded-sm px-2.5 py-1.5 text-sm/5 transition-[background-color,opacity] duration-(--duration-fast)',
                isHovered && 'bg-surface-2',
                isDimmed && 'opacity-55',
              )}
            >
              <div className="flex items-center justify-between gap-3">
                <span className="flex min-w-0 items-center gap-2.5">
                  <span
                    className="inline-block size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: color }}
                    aria-hidden="true"
                  />
                  <span className={slice.isOthers ? 'truncate text-text-muted' : 'truncate font-medium text-text'}>
                    {label}
                  </span>
                </span>
                <bdi dir="ltr" className="shrink-0 font-semibold text-heading tabular-nums">
                  {slice.sharePercentText}
                </bdi>
              </div>
              <span aria-hidden="true" className="h-1 w-full overflow-hidden rounded-full bg-surface-2">
                <span
                  className="block h-full rounded-full transition-all duration-(--duration-slow)"
                  style={{ width: `${barWidth}%`, backgroundColor: color }}
                />
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
