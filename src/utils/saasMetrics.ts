import type {
  FunnelStage,
  MonthlyAggregatedPoint,
  MonthlySegmentRevenuePoint,
  SaasAccount,
  SaasConcreteSegment,
  SaasSegment,
  SaasTimeframe,
} from '../types/portfolio';

export interface SaasKpiSummary {
  endingMrr: number;
  mrrDeltaPct: number;
  arrRunRate: number;
  nrrPct: number;
  nrrDeltaPts: number;
  logoChurnPct: number;
  logoChurnDeltaPts: number;
  newMrr: number;
  expansionMrr: number;
  contractionMrr: number;
  churnedMrr: number;
  netNewMrr: number;
  periodLabel: string;
}

export function filterSaasTimeline(
  points: MonthlySegmentRevenuePoint[],
  timeframe: SaasTimeframe,
  segment: SaasSegment,
): MonthlyAggregatedPoint[] {
  const segmentFiltered =
    segment === 'all' ? points : points.filter((p) => p.segment === segment);

  const byMonth = new Map<string, MonthlyAggregatedPoint>();

  for (const pt of segmentFiltered) {
    const existing = byMonth.get(pt.monthKey);
    const netStep = pt.newMrr + pt.expansionMrr - pt.contractionMrr - pt.churnedMrr;
    if (!existing) {
      byMonth.set(pt.monthKey, {
        monthKey: pt.monthKey,
        monthLabel: pt.monthLabel,
        shortLabel: pt.shortLabel,
        startingMrr: pt.startingMrr,
        newMrr: pt.newMrr,
        expansionMrr: pt.expansionMrr,
        contractionMrr: pt.contractionMrr,
        churnedMrr: pt.churnedMrr,
        netNewMrr: netStep,
        endingMrr: pt.endingMrr,
        activeLogos: pt.activeLogos,
        churnedLogos: pt.churnedLogos,
      });
    } else {
      existing.startingMrr += pt.startingMrr;
      existing.newMrr += pt.newMrr;
      existing.expansionMrr += pt.expansionMrr;
      existing.contractionMrr += pt.contractionMrr;
      existing.churnedMrr += pt.churnedMrr;
      existing.netNewMrr += netStep;
      existing.endingMrr += pt.endingMrr;
      existing.activeLogos += pt.activeLogos;
      existing.churnedLogos += pt.churnedLogos;
    }
  }

  const ordered = Array.from(byMonth.values()).sort((a, b) =>
    a.monthKey.localeCompare(b.monthKey),
  );

  if (timeframe === '6m') {
    return ordered.slice(-6);
  }
  if (timeframe === 'ytd') {
    return ordered.filter((m) => m.monthKey.startsWith('2026-'));
  }
  return ordered.slice(-12);
}

function calcNrrPct(slice: MonthlyAggregatedPoint[]): number {
  if (slice.length === 0) return 100;
  const starting = slice[0].startingMrr;
  if (starting <= 0) return 100;
  const retainedDelta = slice.reduce(
    (sum, p) => sum + p.expansionMrr - p.contractionMrr - p.churnedMrr,
    0,
  );
  // Annualized/period NRR anchored to starting recurring base
  return Number((((starting + retainedDelta) / starting) * 100).toFixed(1));
}

function calcMonthlyLogoChurnPct(slice: MonthlyAggregatedPoint[]): number {
  if (slice.length === 0) return 0;
  const totalChurned = slice.reduce((sum, p) => sum + p.churnedLogos, 0);
  const avgActive =
    slice.reduce((sum, p) => sum + p.activeLogos, 0) / slice.length;
  if (avgActive <= 0) return 0;
  return Number(((totalChurned / (avgActive * slice.length)) * 100).toFixed(2));
}

export function computeSaasKpis(
  filteredPoints: MonthlyAggregatedPoint[],
  timeframe: SaasTimeframe,
): SaasKpiSummary {
  if (filteredPoints.length === 0) {
    return {
      endingMrr: 0,
      mrrDeltaPct: 0,
      arrRunRate: 0,
      nrrPct: 100,
      nrrDeltaPts: 0,
      logoChurnPct: 0,
      logoChurnDeltaPts: 0,
      newMrr: 0,
      expansionMrr: 0,
      contractionMrr: 0,
      churnedMrr: 0,
      netNewMrr: 0,
      periodLabel: 'No data',
    };
  }

  const first = filteredPoints[0];
  const last = filteredPoints[filteredPoints.length - 1];
  const endingMrr = last.endingMrr;
  const arrRunRate = endingMrr * 12;

  const newMrr = filteredPoints.reduce((s, p) => s + p.newMrr, 0);
  const expansionMrr = filteredPoints.reduce((s, p) => s + p.expansionMrr, 0);
  const contractionMrr = filteredPoints.reduce((s, p) => s + p.contractionMrr, 0);
  const churnedMrr = filteredPoints.reduce((s, p) => s + p.churnedMrr, 0);
  const netNewMrr = newMrr + expansionMrr - contractionMrr - churnedMrr;

  const mrrDeltaPct =
    first.startingMrr > 0
      ? Number((((endingMrr - first.startingMrr) / first.startingMrr) * 100).toFixed(1))
      : 0;

  const mid = Math.floor(filteredPoints.length / 2);
  const priorHalf = filteredPoints.slice(0, Math.max(1, mid));
  const recentHalf = filteredPoints.slice(Math.max(1, mid));

  const nrrPct = calcNrrPct(filteredPoints);
  const priorNrr = calcNrrPct(priorHalf);
  const recentNrr = calcNrrPct(recentHalf);
  const nrrDeltaPts = Number((recentNrr - priorNrr).toFixed(1));

  const logoChurnPct = calcMonthlyLogoChurnPct(filteredPoints);
  const priorChurn = calcMonthlyLogoChurnPct(priorHalf);
  const recentChurn = calcMonthlyLogoChurnPct(recentHalf);
  const logoChurnDeltaPts = Number((recentChurn - priorChurn).toFixed(2));

  const windowName =
    timeframe === '6m'
      ? `Last 6M (${first.monthLabel} - ${last.monthLabel})`
      : timeframe === 'ytd'
        ? `YTD 2026 (${first.monthLabel} - ${last.monthLabel})`
        : `Last 12M (${first.monthLabel} - ${last.monthLabel})`;

  return {
    endingMrr,
    mrrDeltaPct,
    arrRunRate,
    nrrPct,
    nrrDeltaPts,
    logoChurnPct,
    logoChurnDeltaPts,
    newMrr,
    expansionMrr,
    contractionMrr,
    churnedMrr,
    netNewMrr,
    periodLabel: windowName,
  };
}

export interface ComputedFunnelStage extends FunnelStage {
  conversionFromTopPct: number;
  stepConversionPct: number;
  denominator: number;
}

export function computeFunnelForSegment(
  funnelBySegment: Record<SaasConcreteSegment, FunnelStage[]>,
  segment: SaasSegment,
): ComputedFunnelStage[] {
  const baseStages: FunnelStage[] =
    segment === 'all'
      ? funnelBySegment.enterprise.map((stage, idx) => ({
          id: stage.id,
          label: stage.label,
          count:
            funnelBySegment.enterprise[idx].count +
            funnelBySegment.mid_market[idx].count +
            funnelBySegment.self_serve[idx].count,
        }))
      : funnelBySegment[segment];

  const topCount = Math.max(1, baseStages[0]?.count ?? 1);
  return baseStages.map((stage, idx) => {
    const prevCount = idx === 0 ? topCount : Math.max(1, baseStages[idx - 1].count);
    return {
      ...stage,
      denominator: topCount,
      conversionFromTopPct: Number(((stage.count / topCount) * 100).toFixed(1)),
      stepConversionPct: Number(((stage.count / prevCount) * 100).toFixed(1)),
    };
  });
}

export function filterAccountsBySegmentAndQuery(
  accounts: SaasAccount[],
  segment: SaasSegment,
  query: string,
): SaasAccount[] {
  const q = query.trim().toLowerCase();
  return accounts.filter((acc) => {
    if (segment !== 'all' && acc.segment !== segment) return false;
    if (!q) return true;
    return (
      acc.name.toLowerCase().includes(q) ||
      acc.owner.toLowerCase().includes(q) ||
      acc.status.toLowerCase().includes(q)
    );
  });
}
