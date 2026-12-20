import React from 'react';
import type { ComputedFunnelStage } from '../../utils/saasMetrics';
import { formatCount, formatPercent } from '../../utils/formatters';

interface ConversionFunnelProps {
  stages: ComputedFunnelStage[];
  segmentLabel: string;
}

export const ConversionFunnel: React.FC<ConversionFunnelProps> = ({
  stages,
  segmentLabel,
}) => {
  const firstStage = stages[0];
  const lastStage = stages[stages.length - 1];
  const totalRate =
    firstStage && lastStage && firstStage.count > 0
      ? (lastStage.count / firstStage.count) * 100
      : 0;

  return (
    <section
      aria-label="Pipeline conversion funnel"
      className="flex flex-col justify-between rounded-lg border border-[#E4E2DC] bg-[#FFFFFF] p-5 dark:border-[#273142] dark:bg-[#151B24]"
    >
      <div>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-bold tracking-tight text-[#14171A] dark:text-[#E6EDF3]">
              {formatPercent(totalRate)} end-to-end conversion in {segmentLabel}
            </h2>
            <p className="mt-0.5 text-xs text-[#5C636A] dark:text-[#93A1B3]">
              Trailing 90-day cohort progression (denominator: {formatCount(firstStage?.count ?? 0)} qualified)
            </p>
          </div>
        </div>

        <ol className="mt-5 space-y-3.5">
          {stages.map((stage, idx) => (
            <li key={stage.id} className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <span className="font-semibold text-[#14171A] dark:text-[#E6EDF3]">
                  {idx + 1}. {stage.label}
                </span>
                <div className="flex items-baseline gap-2 font-mono tabular-nums">
                  <span className="font-semibold text-[#14171A] dark:text-[#E6EDF3]">
                    {formatCount(stage.count)} / {formatCount(stage.denominator)}
                  </span>
                  <span className="text-[11px] font-semibold text-[#1B4D89] dark:text-[#60A5FA]">
                    {formatPercent(stage.conversionFromTopPct)}
                  </span>
                </div>
              </div>

              <div
                className="h-2.5 w-full overflow-hidden rounded-sm bg-[#F1EFE9] dark:bg-[#0D1117]"
                aria-hidden="true"
              >
                <div
                  className={`h-full rounded-sm transition-all ${
                    idx === stages.length - 1
                      ? 'bg-[#0E6B5E] dark:bg-[#2DD4BF]'
                      : 'bg-[#1B4D89] dark:bg-[#60A5FA]'
                  }`}
                  style={{ width: `${Math.max(2, stage.conversionFromTopPct)}%` }}
                />
              </div>

              {idx > 0 && (
                <div className="text-right font-mono text-[11px] text-[#5C636A] tabular-nums dark:text-[#93A1B3]">
                  Step pass-through: {formatPercent(stage.stepConversionPct)}
                </div>
              )}
            </li>
          ))}
        </ol>
      </div>

      <div className="mt-4 border-t border-[#E4E2DC] pt-3 text-xs text-[#5C636A] dark:border-[#273142] dark:text-[#93A1B3]">
        Largest drop occurs between{' '}
        <strong className="font-semibold text-[#14171A] dark:text-[#E6EDF3]">
          {stages[1]?.label ?? 'Trial'}
        </strong>{' '}
        and{' '}
        <strong className="font-semibold text-[#14171A] dark:text-[#E6EDF3]">
          {stages[2]?.label ?? 'Demo'}
        </strong>{' '}
        ({stages[2]?.stepConversionPct ?? 0}% advance).
      </div>
    </section>
  );
};
