import React, { useEffect, useState } from 'react';
import type { MonthlyAggregatedPoint } from '../../types/portfolio';
import { formatCompactUsd, formatUsd } from '../../utils/formatters';

interface MrrMovementChartProps {
  points: MonthlyAggregatedPoint[];
  periodLabel: string;
}

export const MrrMovementChart: React.FC<MrrMovementChartProps> = ({
  points,
  periodLabel,
}) => {
  const [selectedMonthKey, setSelectedMonthKey] = useState<string>(
    points[points.length - 1]?.monthKey ?? '',
  );

  useEffect(() => {
    if (!points.some((p) => p.monthKey === selectedMonthKey)) {
      setSelectedMonthKey(points[points.length - 1]?.monthKey ?? '');
    }
  }, [points, selectedMonthKey]);

  const first = points[0];
  const last = points[points.length - 1];
  const pctChange =
    first && last && first.startingMrr > 0
      ? (((last.endingMrr - first.startingMrr) / first.startingMrr) * 100).toFixed(1)
      : '0.0';

  const maxEnding = Math.max(10_000, ...points.map((p) => p.endingMrr));
  const yCeiling = Math.ceil(maxEnding / 50_000) * 50_000;
  const ticks = [0, yCeiling * 0.25, yCeiling * 0.5, yCeiling * 0.75, yCeiling];

  const activePoint =
    points.find((p) => p.monthKey === selectedMonthKey) ?? last ?? null;

  const chartHeight = 220;
  const chartTopPad = 14;
  const chartBottomY = chartHeight - 28;
  const plotHeight = chartBottomY - chartTopPad;
  const chartLeftPad = 56;
  const chartWidth = 680;
  const plotWidth = chartWidth - chartLeftPad - 12;
  const slotWidth = points.length > 0 ? plotWidth / points.length : plotWidth;
  const barWidth = Math.min(34, Math.max(16, slotWidth * 0.56));

  return (
    <section
      aria-label="Monthly recurring revenue trajectory"
      className="relative flex min-w-0 flex-col justify-between rounded-lg border border-[#E4E2DC] bg-[#FFFFFF] p-5 dark:border-[#273142] dark:bg-[#151B24]"
    >
      <div>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-bold tracking-tight text-[#14171A] dark:text-[#E6EDF3]">
              Ending MRR reached {last ? formatCompactUsd(last.endingMrr) : '$0'} (+{pctChange}% over period)
            </h2>
            <p className="mt-0.5 text-xs text-[#5C636A] dark:text-[#93A1B3]">
              Monthly ending recurring revenue in USD (axis starts at $0) · {periodLabel}
            </p>
          </div>
          <span className="rounded border border-[#E4E2DC] bg-[#F8F7F4] px-2 py-0.5 font-mono text-[11px] font-medium text-[#5C636A] dark:border-[#273142] dark:bg-[#0D1117] dark:text-[#93A1B3]">
            Click or Tab bars for breakdown
          </span>
        </div>

        {/* Selected Month Explicit Strip (keyboard + touch friendly, never hover-only) */}
        {activePoint && (
          <div
            aria-live="polite"
            className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#E4E2DC] bg-[#F8F7F4] px-3.5 py-2.5 text-xs tabular-nums dark:border-[#273142] dark:bg-[#0D1117]"
          >
            <div className="font-semibold text-[#14171A] dark:text-[#E6EDF3]">
              {activePoint.monthLabel}:{' '}
              <span className="font-mono text-[#1B4D89] dark:text-[#60A5FA]">
                {formatUsd(activePoint.endingMrr)}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px]">
              <span className="text-[#0E6B5E] dark:text-[#2DD4BF]">
                New +{formatCompactUsd(activePoint.newMrr)}
              </span>
              <span className="text-[#1B4D89] dark:text-[#60A5FA]">
                Exp +{formatCompactUsd(activePoint.expansionMrr)}
              </span>
              <span className="text-[#B4432C] dark:text-[#F87171]">
                Loss -{formatCompactUsd(activePoint.contractionMrr + activePoint.churnedMrr)}
              </span>
              <span className="font-semibold text-[#14171A] dark:text-[#E6EDF3]">
                Net +{formatCompactUsd(activePoint.netNewMrr)}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Zero-based SVG Chart with Keyboard-Selectable Bars */}
      <div className="mt-4 overflow-x-auto">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="h-56 w-full min-w-[460px] select-none"
          role="img"
          aria-label={`Monthly Ending MRR bar chart from $0 to ${formatCompactUsd(yCeiling)} over ${periodLabel}`}
        >
          {ticks.map((tickVal) => {
            const ratio = tickVal / yCeiling;
            const y = chartBottomY - ratio * plotHeight;
            return (
              <g key={tickVal}>
                <line
                  x1={chartLeftPad}
                  x2={chartWidth - 10}
                  y1={y}
                  y2={y}
                  stroke="currentColor"
                  className={
                    tickVal === 0
                      ? 'text-[#14171A]/30 dark:text-[#E6EDF3]/30'
                      : 'text-[#E4E2DC] dark:text-[#273142]'
                  }
                  strokeWidth={tickVal === 0 ? 1.5 : 1}
                />
                <text
                  x={chartLeftPad - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-[#5C636A] font-mono text-[11px] tabular-nums dark:fill-[#93A1B3]"
                >
                  {tickVal === 0 ? '$0' : formatCompactUsd(tickVal)}
                </text>
              </g>
            );
          })}

          {points.map((pt, idx) => {
            const ratio = pt.endingMrr / yCeiling;
            const h = Math.max(2, ratio * plotHeight);
            const xCenter = chartLeftPad + slotWidth * idx + slotWidth / 2;
            const x = xCenter - barWidth / 2;
            const y = chartBottomY - h;
            const isSelected = activePoint?.monthKey === pt.monthKey;

            return (
              <g key={pt.monthKey}>
                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={h}
                  rx={3}
                  role="button"
                  tabIndex={0}
                  aria-pressed={isSelected}
                  aria-label={`${pt.monthLabel}: Ending MRR ${formatUsd(pt.endingMrr)}, Net New ${formatUsd(pt.netNewMrr)}`}
                  onClick={() => setSelectedMonthKey(pt.monthKey)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedMonthKey(pt.monthKey);
                    }
                  }}
                  className={
                    isSelected
                      ? 'cursor-pointer fill-[#0E6B5E] dark:fill-[#2DD4BF]'
                      : 'cursor-pointer fill-[#1B4D89]/80 hover:fill-[#1B4D89] dark:fill-[#60A5FA]/75 dark:hover:fill-[#60A5FA]'
                  }
                />
                {(points.length <= 6 || idx === points.length - 1 || isSelected) && (
                  <text
                    x={xCenter}
                    y={Math.max(chartTopPad, y - 5)}
                    textAnchor="middle"
                    className={`font-mono text-[10px] tabular-nums ${
                      isSelected
                        ? 'fill-[#14171A] font-bold dark:fill-[#E6EDF3]'
                        : 'fill-[#5C636A] dark:fill-[#93A1B3]'
                    }`}
                  >
                    {formatCompactUsd(pt.endingMrr)}
                  </text>
                )}
                <text
                  x={xCenter}
                  y={chartHeight - 8}
                  textAnchor="middle"
                  className={`font-mono text-[11px] ${
                    isSelected
                      ? 'fill-[#14171A] font-bold dark:fill-[#E6EDF3]'
                      : 'fill-[#5C636A] dark:fill-[#93A1B3]'
                  }`}
                >
                  {pt.shortLabel}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Screen-reader & text-only accessible table fallback */}
      <div className="sr-only">
        <table>
          <caption>Monthly recurring revenue movement ({periodLabel})</caption>
          <thead>
            <tr>
              <th>Month</th>
              <th>Ending MRR</th>
              <th>New MRR</th>
              <th>Expansion MRR</th>
              <th>Contraction and Churn</th>
              <th>Net New MRR</th>
            </tr>
          </thead>
          <tbody>
            {points.map((pt) => (
              <tr key={pt.monthKey}>
                <td>{pt.monthLabel}</td>
                <td>{formatUsd(pt.endingMrr)}</td>
                <td>{formatUsd(pt.newMrr)}</td>
                <td>{formatUsd(pt.expansionMrr)}</td>
                <td>{formatUsd(pt.contractionMrr + pt.churnedMrr)}</td>
                <td>{formatUsd(pt.netNewMrr)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};
