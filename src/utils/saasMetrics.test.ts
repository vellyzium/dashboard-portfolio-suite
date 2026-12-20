import test from 'node:test';
import assert from 'node:assert/strict';
import { SAAS_FUNNEL_BY_SEGMENT, SAAS_REVENUE_POINTS } from '../data/saasSeedData';
import { buildCsv } from './formatters';
import {
  computeFunnelForSegment,
  computeSaasKpis,
  filterSaasTimeline,
} from './saasMetrics';

test('filterSaasTimeline slices 6m vs 12m accurately and aggregates all segments', () => {
  const all6m = filterSaasTimeline(SAAS_REVENUE_POINTS, '6m', 'all');
  const all12m = filterSaasTimeline(SAAS_REVENUE_POINTS, '12m', 'all');
  assert.equal(all6m.length, 6);
  assert.equal(all12m.length, 12);
  assert.equal(all6m[0].monthKey, '2026-07');
  assert.equal(all6m[5].monthKey, '2026-12');

  const ent6m = filterSaasTimeline(SAAS_REVENUE_POINTS, '6m', 'enterprise');
  const mid6m = filterSaasTimeline(SAAS_REVENUE_POINTS, '6m', 'mid_market');
  const self6m = filterSaasTimeline(SAAS_REVENUE_POINTS, '6m', 'self_serve');
  assert.equal(
    all6m[5].endingMrr,
    ent6m[5].endingMrr + mid6m[5].endingMrr + self6m[5].endingMrr,
  );
});

test('computeSaasKpis calculates positive growth, ARR = 12 * MRR, NRR > 100%, and bounded logo churn', () => {
  const timeline = filterSaasTimeline(SAAS_REVENUE_POINTS, '6m', 'all');
  const kpis = computeSaasKpis(timeline, '6m');

  assert.equal(kpis.arrRunRate, kpis.endingMrr * 12);
  assert.ok(kpis.mrrDeltaPct > 0);
  assert.ok(kpis.nrrPct > 100);
  assert.ok(kpis.logoChurnPct > 0 && kpis.logoChurnPct < 10);
  assert.match(kpis.periodLabel, /Last 6M/);
});

test('computeFunnelForSegment computes conversion denominators across all segments and individual segments', () => {
  const allFunnel = computeFunnelForSegment(SAAS_FUNNEL_BY_SEGMENT, 'all');
  assert.equal(allFunnel.length, 5);
  assert.equal(allFunnel[0].conversionFromTopPct, 100);
  assert.equal(
    allFunnel[0].count,
    SAAS_FUNNEL_BY_SEGMENT.enterprise[0].count +
      SAAS_FUNNEL_BY_SEGMENT.mid_market[0].count +
      SAAS_FUNNEL_BY_SEGMENT.self_serve[0].count,
  );
  assert.equal(allFunnel[4].denominator, allFunnel[0].count);
  assert.ok(allFunnel[4].conversionFromTopPct < 20);
});

test('buildCsv escapes commas, quotes, and leading spreadsheet formula characters', () => {
  const csv = buildCsv(
    ['Account', 'MRR'],
    [
      ['=HYPERLINK("bad")', 12000],
      ['Northstar, Inc.', 'Quote "Test"'],
    ],
  );
  assert.equal(
    csv,
    'Account,MRR\r\n"\'=HYPERLINK(""bad"")",12000\r\n"Northstar, Inc.","Quote ""Test"""',
  );
});
