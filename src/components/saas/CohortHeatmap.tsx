import React from 'react';
import type { CohortRow } from '../../types/portfolio';

interface CohortHeatmapProps {
  rows: CohortRow[];
}

function getSequentialCellClasses(pct: number | null): string {
  if (pct === null) {
    return 'bg-[#F8F7F4] text-[#5C636A] dark:bg-[#0D1117] dark:text-[#93A1B3]';
  }
  if (pct >= 97) {
    return 'bg-[#1B4D89] text-white dark:bg-[#1E40AF] dark:text-[#F8FAFC]';
  }
  if (pct >= 94) {
    return 'bg-[#2C64A3] text-white dark:bg-[#1D4ED8]/80 dark:text-[#F8FAFC]';
  }
  if (pct >= 91) {
    return 'bg-[#DCE7F5] text-[#14171A] dark:bg-[#1E3A5F] dark:text-[#E6EDF3]';
  }
  return 'bg-[#EDF3FA] text-[#14171A] dark:bg-[#17263B] dark:text-[#E6EDF3]';
}

export const CohortHeatmap: React.FC<CohortHeatmapProps> = ({ rows }) => {
  const monthCols = ['M0', 'M1', 'M2', 'M3', 'M4', 'M5'];

  return (
    <section
      aria-label="Logo cohort retention matrix"
      className="min-w-0 rounded-lg border border-[#E4E2DC] bg-[#FFFFFF] p-5 dark:border-[#273142] dark:bg-[#151B24]"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-bold tracking-tight text-[#14171A] dark:text-[#E6EDF3]">
            M5 logo retention held at 90% on Q3 cohorts, rising to 98% M1 in Q4
          </h2>
          <p className="mt-0.5 text-xs text-[#5C636A] dark:text-[#93A1B3]">
            Monthly active customer logo retention by signup month (Jul 2026 - Dec 2026, single-hue cobalt scale)
          </p>
        </div>

        <div className="flex items-center gap-2 font-mono text-[11px] text-[#5C636A] dark:text-[#93A1B3]">
          <span>Lower</span>
          <span className="inline-block h-3 w-4 rounded-xs bg-[#EDF3FA] border border-[#E4E2DC] dark:bg-[#17263B] dark:border-[#273142]" aria-hidden="true" />
          <span className="inline-block h-3 w-4 rounded-xs bg-[#DCE7F5] dark:bg-[#1E3A5F]" aria-hidden="true" />
          <span className="inline-block h-3 w-4 rounded-xs bg-[#2C64A3] dark:bg-[#1D4ED8]/80" aria-hidden="true" />
          <span className="inline-block h-3 w-4 rounded-xs bg-[#1B4D89] dark:bg-[#1E40AF]" aria-hidden="true" />
          <span>100%</span>
        </div>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[540px] border-separate border-spacing-1 text-left text-xs">
          <thead>
            <tr className="font-mono text-[11px] font-semibold text-[#5C636A] dark:text-[#93A1B3]">
              <th scope="col" className="px-2 py-1.5">Cohort</th>
              <th scope="col" className="px-2 py-1.5 text-right">Accounts (n)</th>
              {monthCols.map((m) => (
                <th key={m} scope="col" className="px-2 py-1.5 text-center">
                  {m}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.cohortLabel}>
                <th
                  scope="row"
                  className="px-2 py-2 font-semibold text-[#14171A] whitespace-nowrap dark:text-[#E6EDF3]"
                >
                  {row.cohortLabel}
                </th>
                <td className="px-2 py-2 text-right font-mono text-[#5C636A] tabular-nums dark:text-[#93A1B3]">
                  {row.cohortSize}
                </td>
                {row.retentionPcts.map((pct, idx) => (
                  <td
                    key={idx}
                    className={`rounded-sm px-2.5 py-2 text-center font-mono font-semibold tabular-nums ${getSequentialCellClasses(
                      pct,
                    )}`}
                  >
                    {pct === null ? '-' : `${pct}%`}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};
