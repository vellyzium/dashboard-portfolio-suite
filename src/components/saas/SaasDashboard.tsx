import React, { useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, Download, Search, X } from 'lucide-react';
import {
  SAAS_ACCOUNTS,
  SAAS_COHORT_MATRIX,
  SAAS_FUNNEL_BY_SEGMENT,
  SAAS_REVENUE_POINTS,
  SEGMENT_LABELS,
} from '../../data/saasSeedData';
import type { SaasAccount, SaasSegment, SaasTimeframe } from '../../types/portfolio';
import {
  buildCsv,
  formatCompactUsd,
  formatPercent,
  formatSignedDelta,
  formatUsd,
  triggerCsvDownload,
} from '../../utils/formatters';
import {
  computeFunnelForSegment,
  computeSaasKpis,
  filterAccountsBySegmentAndQuery,
  filterSaasTimeline,
} from '../../utils/saasMetrics';
import { AccountDetailDrawer } from './AccountDetailDrawer';
import { CohortHeatmap } from './CohortHeatmap';
import { ConversionFunnel } from './ConversionFunnel';
import { MrrMovementChart } from './MrrMovementChart';

type AccountSortKey = 'name' | 'segment' | 'mrr' | 'seats' | 'healthScore' | 'renewalDate';

const SEGMENT_FILTERS: Array<{ id: SaasSegment; label: string }> = [
  { id: 'all', label: 'All Segments' },
  { id: 'enterprise', label: 'Enterprise' },
  { id: 'mid_market', label: 'Mid-Market' },
  { id: 'self_serve', label: 'Self-Serve' },
];

const TIMEFRAME_OPTIONS: Array<{ id: SaasTimeframe; label: string }> = [
  { id: '6m', label: 'Last 6M' },
  { id: '12m', label: 'Last 12M' },
  { id: 'ytd', label: 'YTD 2026' },
];

export const SaasDashboard: React.FC = () => {
  const [timeframe, setTimeframe] = useState<SaasTimeframe>('6m');
  const [segment, setSegment] = useState<SaasSegment>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortKey, setSortKey] = useState<AccountSortKey>('mrr');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);
  const [exportStatus, setExportStatus] = useState<string | null>(null);

  const lastDrawerTriggerRef = useRef<HTMLButtonElement | null>(null);

  const timeline = useMemo(
    () => filterSaasTimeline(SAAS_REVENUE_POINTS, timeframe, segment),
    [timeframe, segment],
  );
  const kpis = useMemo(
    () => computeSaasKpis(timeline, timeframe),
    [timeline, timeframe],
  );
  const funnelStages = useMemo(
    () => computeFunnelForSegment(SAAS_FUNNEL_BY_SEGMENT, segment),
    [segment],
  );

  const visibleAccounts = useMemo(() => {
    const filtered = filterAccountsBySegmentAndQuery(SAAS_ACCOUNTS, segment, searchQuery);
    const mult = sortDir === 'asc' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      if (sortKey === 'name' || sortKey === 'renewalDate') {
        return a[sortKey].localeCompare(b[sortKey]) * mult;
      }
      if (sortKey === 'segment') {
        return SEGMENT_LABELS[a.segment].localeCompare(SEGMENT_LABELS[b.segment]) * mult;
      }
      if (sortKey === 'seats') {
        const aPct = a.seatLimit > 0 ? a.seatsUsed / a.seatLimit : 0;
        const bPct = b.seatLimit > 0 ? b.seatsUsed / b.seatLimit : 0;
        return (aPct - bPct) * mult;
      }
      return (a[sortKey] - b[sortKey]) * mult;
    });
  }, [segment, searchQuery, sortKey, sortDir]);

  const selectedAccount = useMemo<SaasAccount | null>(
    () =>
      selectedAccountId
        ? SAAS_ACCOUNTS.find((a) => a.id === selectedAccountId) ?? null
        : null,
    [selectedAccountId],
  );

  const handleSort = (key: AccountSortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'name' || key === 'segment' || key === 'renewalDate' ? 'asc' : 'desc');
    }
  };

  const renderSortIcon = (key: AccountSortKey) => {
    if (sortKey !== key) {
      return <ArrowUpDown className="h-3.5 w-3.5 text-[#5C636A] dark:text-[#93A1B3]" aria-hidden="true" />;
    }
    return sortDir === 'asc' ? (
      <ArrowUp className="h-3.5 w-3.5 text-[#1B4D89] dark:text-[#60A5FA]" aria-hidden="true" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5 text-[#1B4D89] dark:text-[#60A5FA]" aria-hidden="true" />
    );
  };

  const handleExportCsv = () => {
    const csv = buildCsv(
      ['Account', 'Segment', 'MRR (USD)', 'Seats Used', 'Seat Limit', 'Health Score', 'Status', 'Renewal Date', 'Owner'],
      visibleAccounts.map((a) => [
        a.name,
        SEGMENT_LABELS[a.segment],
        a.mrr,
        a.seatsUsed,
        a.seatLimit,
        a.healthScore,
        a.status,
        a.renewalDate,
        a.owner,
      ]),
    );
    triggerCsvDownload(`ledgerline-accounts-${segment}.csv`, csv);
    setExportStatus(`Exported ${visibleAccounts.length} accounts to CSV.`);
    window.setTimeout(() => setExportStatus(null), 3200);
  };

  const activeSegmentLabel =
    SEGMENT_FILTERS.find((s) => s.id === segment)?.label ?? 'All Segments';

  return (
    <div className="mx-auto max-w-[1400px] space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
      {/* Header & Global Filters */}
      <div className="flex flex-col gap-4 border-b border-[#E4E2DC] pb-5 dark:border-[#273142] lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#1B4D89] dark:text-[#60A5FA]">
            Ledgerline Cloud · Executive Revenue Ledger
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#14171A] sm:text-3xl dark:text-[#E6EDF3]">
            Revenue &amp; Retention Overview
          </h1>
          <p className="mt-1 text-xs text-[#5C636A] tabular-nums dark:text-[#93A1B3]">
            Reporting window: {kpis.periodLabel} · Segment scope: {activeSegmentLabel} · Currency: USD
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Timeframe filter"
            className="inline-flex rounded-md border border-[#E4E2DC] bg-[#FFFFFF] p-0.5 dark:border-[#273142] dark:bg-[#151B24]"
          >
            {TIMEFRAME_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={timeframe === opt.id}
                onClick={() => setTimeframe(opt.id)}
                data-testid={`saas-timeframe-${opt.id}`}
                className={`rounded px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  timeframe === opt.id
                    ? 'bg-[#1B4D89] text-white dark:bg-[#2563EB]'
                    : 'text-[#5C636A] hover:text-[#14171A] dark:text-[#93A1B3] dark:hover:text-[#E6EDF3]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <label htmlFor="saas-segment-select" className="sr-only">
              Segment filter
            </label>
            <select
              id="saas-segment-select"
              value={segment}
              onChange={(e) => setSegment(e.target.value as SaasSegment)}
              data-testid="saas-segment-select"
              className="rounded-md border border-[#E4E2DC] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#14171A] dark:border-[#273142] dark:bg-[#151B24] dark:text-[#E6EDF3]"
            >
              {SEGMENT_FILTERS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={visibleAccounts.length === 0}
            data-testid="saas-export-csv-btn"
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E4E2DC] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#14171A] transition-colors hover:bg-[#F1EFE9] disabled:opacity-50 dark:border-[#273142] dark:bg-[#151B24] dark:text-[#E6EDF3] dark:hover:bg-[#1D2532]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {exportStatus && (
        <div
          role="status"
          className="rounded-md border border-[#0E6B5E]/30 bg-[#0E6B5E]/10 px-4 py-2 text-xs font-semibold text-[#0E6B5E] dark:border-[#2DD4BF]/30 dark:bg-[#2DD4BF]/10 dark:text-[#2DD4BF]"
        >
          {exportStatus}
        </div>
      )}

      {/* Asymmetric KPI Hierarchy (12 cols: 5-col primary anchor + 7-col supporting trio) */}
      <section aria-label="Key financial metrics" className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="flex min-w-0 flex-col justify-between rounded-lg border border-[#E4E2DC] bg-[#FFFFFF] p-5 dark:border-[#273142] dark:bg-[#151B24] xl:col-span-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#5C636A] dark:text-[#93A1B3]">
                Ending Net MRR ({activeSegmentLabel})
              </span>
              <span className="rounded border border-[#0E6B5E]/25 bg-[#0E6B5E]/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#0E6B5E] tabular-nums dark:border-[#2DD4BF]/30 dark:bg-[#2DD4BF]/10 dark:text-[#2DD4BF]">
                ▲ {formatSignedDelta(kpis.mrrDeltaPct, '%')} vs period start
              </span>
            </div>

            <div
              data-testid="saas-ending-mrr"
              className="mt-2 font-mono text-3xl font-bold tracking-tight text-[#14171A] tabular-nums dark:text-[#E6EDF3]"
            >
              {formatUsd(kpis.endingMrr)}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 border-t border-[#E4E2DC] pt-3 font-mono text-[11px] tabular-nums dark:border-[#273142]">
            <div>
              <div className="text-[#5C636A] dark:text-[#93A1B3]">New Business</div>
              <div className="mt-0.5 font-semibold text-[#0E6B5E] dark:text-[#2DD4BF]">
                +{formatCompactUsd(kpis.newMrr)}
              </div>
            </div>
            <div>
              <div className="text-[#5C636A] dark:text-[#93A1B3]">Expansion</div>
              <div className="mt-0.5 font-semibold text-[#1B4D89] dark:text-[#60A5FA]">
                +{formatCompactUsd(kpis.expansionMrr)}
              </div>
            </div>
            <div>
              <div className="text-[#5C636A] dark:text-[#93A1B3]">Churn &amp; Contr.</div>
              <div className="mt-0.5 font-semibold text-[#B4432C] dark:text-[#F87171]">
                -{formatCompactUsd(kpis.churnedMrr + kpis.contractionMrr)}
              </div>
            </div>
          </div>
        </div>

        <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-3 xl:col-span-7">
          <div className="flex flex-col justify-between rounded-lg border border-[#E4E2DC] bg-[#FFFFFF] p-5 dark:border-[#273142] dark:bg-[#151B24]">
            <div>
              <span className="text-xs font-semibold text-[#5C636A] dark:text-[#93A1B3]">
                Annualized Run Rate (ARR)
              </span>
              <div className="mt-2 font-mono text-2xl font-bold text-[#14171A] tabular-nums dark:text-[#E6EDF3]">
                {formatCompactUsd(kpis.arrRunRate)}
              </div>
            </div>
            <div className="mt-4 border-t border-[#E4E2DC] pt-3 text-xs tabular-nums dark:border-[#273142]">
              <span className="font-mono font-semibold text-[#0E6B5E] dark:text-[#2DD4BF]">
                ▲ +{formatCompactUsd(kpis.netNewMrr * 12)}
              </span>{' '}
              <span className="text-[#5C636A] dark:text-[#93A1B3]">net ARR added in window</span>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-lg border border-[#E4E2DC] bg-[#FFFFFF] p-5 dark:border-[#273142] dark:bg-[#151B24]">
            <div>
              <span className="text-xs font-semibold text-[#5C636A] dark:text-[#93A1B3]">
                Net Revenue Retention (NRR)
              </span>
              <div className="mt-2 font-mono text-2xl font-bold text-[#1B4D89] tabular-nums dark:text-[#60A5FA]">
                {formatPercent(kpis.nrrPct)}
              </div>
            </div>
            <div className="mt-4 border-t border-[#E4E2DC] pt-3 text-xs tabular-nums dark:border-[#273142]">
              <span
                className={`font-mono font-semibold ${
                  kpis.nrrDeltaPts >= 0
                    ? 'text-[#0E6B5E] dark:text-[#2DD4BF]'
                    : 'text-[#B4432C] dark:text-[#F87171]'
                }`}
              >
                {kpis.nrrDeltaPts >= 0 ? '▲' : '▼'} {formatSignedDelta(kpis.nrrDeltaPts, ' pts')}
              </span>{' '}
              <span className="text-[#5C636A] dark:text-[#93A1B3]">vs prior half</span>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-lg border border-[#E4E2DC] bg-[#FFFFFF] p-5 dark:border-[#273142] dark:bg-[#151B24]">
            <div>
              <span className="text-xs font-semibold text-[#5C636A] dark:text-[#93A1B3]">
                Monthly Logo Churn
              </span>
              <div className="mt-2 font-mono text-2xl font-bold text-[#14171A] tabular-nums dark:text-[#E6EDF3]">
                {formatPercent(kpis.logoChurnPct, 2)}
              </div>
            </div>
            <div className="mt-4 border-t border-[#E4E2DC] pt-3 text-xs tabular-nums dark:border-[#273142]">
              {/* Lower churn is positive (teal) */}
              <span
                className={`font-mono font-semibold ${
                  kpis.logoChurnDeltaPts <= 0
                    ? 'text-[#0E6B5E] dark:text-[#2DD4BF]'
                    : 'text-[#B4432C] dark:text-[#F87171]'
                }`}
              >
                {kpis.logoChurnDeltaPts <= 0 ? '▼' : '▲'}{' '}
                {formatSignedDelta(kpis.logoChurnDeltaPts, ' pts', 2)}
              </span>{' '}
              <span className="text-[#5C636A] dark:text-[#93A1B3]">
                {kpis.logoChurnDeltaPts <= 0 ? 'improved vs prior half' : 'vs prior half'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Primary Analytics Pair */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="min-w-0 xl:col-span-7">
          <MrrMovementChart points={timeline} periodLabel={kpis.periodLabel} />
        </div>
        <div className="min-w-0 xl:col-span-5">
          <ConversionFunnel stages={funnelStages} segmentLabel={activeSegmentLabel} />
        </div>
      </div>

      {/* Sequential Blue-Slate Cohort Matrix */}
      <CohortHeatmap rows={SAAS_COHORT_MATRIX} />

      {/* Customer Accounts Ledger */}
      <section
        aria-label="Customer accounts ledger"
        className="space-y-3 rounded-lg border border-[#E4E2DC] bg-[#FFFFFF] p-5 dark:border-[#273142] dark:bg-[#151B24]"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold tracking-tight text-[#14171A] dark:text-[#E6EDF3]">
              Active Accounts Ledger
            </h2>
            <p className="text-xs text-[#5C636A] tabular-nums dark:text-[#93A1B3]">
              Showing {visibleAccounts.length} accounts in {activeSegmentLabel}. Select any row to inspect 6-month revenue history.
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <label htmlFor="saas-account-search" className="sr-only">
              Filter customer accounts
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5C636A] dark:text-[#93A1B3]"
              aria-hidden="true"
            />
            <input
              id="saas-account-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search account, owner, or status..."
              className="w-full rounded-md border border-[#E4E2DC] bg-[#F8F7F4] py-1.5 pl-8 pr-8 text-xs text-[#14171A] placeholder:text-[#5C636A] dark:border-[#273142] dark:bg-[#0D1117] dark:text-[#E6EDF3] dark:placeholder:text-[#93A1B3]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search query"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-[#5C636A] hover:text-[#14171A] dark:text-[#93A1B3] dark:hover:text-[#E6EDF3]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {visibleAccounts.length === 0 ? (
          <div className="rounded-md border border-[#E4E2DC] bg-[#F8F7F4] px-4 py-10 text-center dark:border-[#273142] dark:bg-[#0D1117]">
            <p className="text-sm font-semibold text-[#14171A] dark:text-[#E6EDF3]">
              No customer accounts match "{searchQuery}" in {activeSegmentLabel}.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSegment('all');
              }}
              className="mt-3 rounded-md bg-[#1B4D89] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#163F70] dark:bg-[#2563EB]"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-md border border-[#E4E2DC] dark:border-[#273142]">
            <table className="w-full min-w-[740px] border-collapse text-left text-xs">
              <thead className="bg-[#F8F7F4] font-semibold text-[#5C636A] dark:bg-[#0D1117] dark:text-[#93A1B3]">
                <tr>
                  <th scope="col" className="px-3.5 py-2.5">
                    <button
                      type="button"
                      onClick={() => handleSort('name')}
                      className="inline-flex items-center gap-1 hover:text-[#14171A] dark:hover:text-[#E6EDF3]"
                    >
                      <span>Account</span>
                      {renderSortIcon('name')}
                    </button>
                  </th>
                  <th scope="col" className="px-3.5 py-2.5">
                    <button
                      type="button"
                      onClick={() => handleSort('segment')}
                      className="inline-flex items-center gap-1 hover:text-[#14171A] dark:hover:text-[#E6EDF3]"
                    >
                      <span>Segment</span>
                      {renderSortIcon('segment')}
                    </button>
                  </th>
                  <th scope="col" className="px-3.5 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('mrr')}
                      className="inline-flex items-center gap-1 hover:text-[#14171A] dark:hover:text-[#E6EDF3]"
                    >
                      <span>MRR</span>
                      {renderSortIcon('mrr')}
                    </button>
                  </th>
                  <th scope="col" className="px-3.5 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('seats')}
                      className="inline-flex items-center gap-1 hover:text-[#14171A] dark:hover:text-[#E6EDF3]"
                    >
                      <span>Seats</span>
                      {renderSortIcon('seats')}
                    </button>
                  </th>
                  <th scope="col" className="px-3.5 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('healthScore')}
                      className="inline-flex items-center gap-1 hover:text-[#14171A] dark:hover:text-[#E6EDF3]"
                    >
                      <span>Health</span>
                      {renderSortIcon('healthScore')}
                    </button>
                  </th>
                  <th scope="col" className="px-3.5 py-2.5">Status</th>
                  <th scope="col" className="px-3.5 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('renewalDate')}
                      className="inline-flex items-center gap-1 hover:text-[#14171A] dark:hover:text-[#E6EDF3]"
                    >
                      <span>Renewal</span>
                      {renderSortIcon('renewalDate')}
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E2DC] dark:divide-[#273142]">
                {visibleAccounts.map((acc) => {
                  const statusTone =
                    acc.status === 'At Risk'
                      ? 'bg-[#B4432C]/12 text-[#B4432C] dark:bg-[#F87171]/15 dark:text-[#F87171]'
                      : acc.status === 'Expansion Watch'
                        ? 'bg-[#1B4D89]/12 text-[#1B4D89] dark:bg-[#60A5FA]/15 dark:text-[#60A5FA]'
                        : 'bg-[#0E6B5E]/12 text-[#0E6B5E] dark:bg-[#2DD4BF]/15 dark:text-[#2DD4BF]';

                  return (
                    <tr
                      key={acc.id}
                      className="transition-colors hover:bg-[#F8F7F4] dark:hover:bg-[#1D2532]/60"
                    >
                      <td className="px-3.5 py-3">
                        <button
                          type="button"
                          onClick={(e) => {
                            lastDrawerTriggerRef.current = e.currentTarget;
                            setSelectedAccountId(acc.id);
                          }}
                          data-testid={`saas-account-row-${acc.id}`}
                          className="text-left font-semibold text-[#14171A] hover:text-[#1B4D89] hover:underline dark:text-[#E6EDF3] dark:hover:text-[#60A5FA]"
                        >
                          {acc.name}
                        </button>
                        <div className="mt-0.5 font-mono text-[11px] text-[#5C636A] dark:text-[#93A1B3]">
                          Owner: {acc.owner}
                        </div>
                      </td>
                      <td className="px-3.5 py-3 text-[#5C636A] dark:text-[#93A1B3]">
                        {SEGMENT_LABELS[acc.segment]}
                      </td>
                      <td className="px-3.5 py-3 text-right font-mono font-semibold text-[#0E6B5E] tabular-nums dark:text-[#2DD4BF]">
                        {formatUsd(acc.mrr)}
                      </td>
                      <td className="px-3.5 py-3 text-right font-mono tabular-nums">
                        {acc.seatsUsed} / {acc.seatLimit}
                      </td>
                      <td className="px-3.5 py-3 text-right font-mono font-semibold tabular-nums">
                        {acc.healthScore}
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap">
                        <span className={`inline-block rounded px-2 py-0.5 text-[11px] font-semibold ${statusTone}`}>
                          {acc.status}
                        </span>
                      </td>
                      <td className="px-3.5 py-3 text-right font-mono text-[#5C636A] tabular-nums dark:text-[#93A1B3]">
                        {acc.renewalDate}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <AccountDetailDrawer
        account={selectedAccount}
        onClose={() => {
          setSelectedAccountId(null);
          lastDrawerTriggerRef.current?.focus();
        }}
      />
    </div>
  );
};
