export type DemoId = 'saas' | 'ops';

export type ThemeMode = 'light' | 'dark';

export type SaasTimeframe = '6m' | '12m' | 'ytd';

export type SaasSegment = 'all' | 'enterprise' | 'mid_market' | 'self_serve';

export type SaasConcreteSegment = Exclude<SaasSegment, 'all'>;

export interface MonthlySegmentRevenuePoint {
  monthKey: string; // e.g. '2026-01'
  monthLabel: string; // e.g. 'Jan 2026'
  shortLabel: string; // e.g. 'Jan'
  segment: SaasConcreteSegment;
  startingMrr: number;
  newMrr: number;
  expansionMrr: number;
  contractionMrr: number;
  churnedMrr: number;
  endingMrr: number;
  activeLogos: number;
  churnedLogos: number;
}

export interface MonthlyAggregatedPoint {
  monthKey: string;
  monthLabel: string;
  shortLabel: string;
  startingMrr: number;
  newMrr: number;
  expansionMrr: number;
  contractionMrr: number;
  churnedMrr: number;
  netNewMrr: number;
  endingMrr: number;
  activeLogos: number;
  churnedLogos: number;
}

export interface FunnelStage {
  id: 'qualified' | 'trial' | 'demo' | 'security' | 'paid';
  label: string;
  count: number;
}

export interface CohortRow {
  cohortLabel: string;
  cohortSize: number;
  retentionPcts: Array<number | null>; // M0..M5
}

export interface SaasAccount {
  id: string;
  name: string;
  segment: SaasConcreteSegment;
  mrr: number;
  priorMrr: number;
  seatsUsed: number;
  seatLimit: number;
  healthScore: number; // 0..100
  renewalDate: string; // YYYY-MM-DD
  owner: string;
  status: 'Active' | 'Expansion Watch' | 'At Risk';
  monthlyHistory: Array<{ label: string; mrr: number }>;
  nextAction: string;
}

export type OpsRole = 'admin' | 'manager' | 'staff';

export type OpsSubView = 'inventory' | 'approvals' | 'audit';

export type StockStatus = 'healthy' | 'low' | 'out';

export type WarehouseName = 'Austin Hub' | 'Newark Depot' | 'Rotterdam Port';

export type InventoryCategory =
  | 'Telemetry Sensors'
  | 'Power Modules'
  | 'Field Enclosures'
  | 'Cabling Kits';

export interface InventorySku {
  id: string;
  sku: string;
  name: string;
  warehouse: WarehouseName;
  category: InventoryCategory;
  onHand: number;
  reorderPoint: number;
  unitCostUsd: number;
  unitPriceUsd: number;
  supplier: string;
  updatedAt: string;
}

export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface RestockRequest {
  id: string;
  skuId: string;
  skuCode: string;
  skuName: string;
  warehouse: WarehouseName;
  quantity: number;
  estimatedCostUsd: number;
  requestedBy: string;
  requestedAt: string;
  businessReason: string;
  status: ApprovalStatus;
  decidedBy?: string;
  decidedAt?: string;
  decisionReason?: string;
}

export type AuditActionType =
  | 'SKU Created'
  | 'SKU Updated'
  | 'SKU Deleted'
  | 'Stock Adjusted'
  | 'Restock Approved'
  | 'Restock Rejected';

export interface AuditLogItem {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: OpsRole;
  action: AuditActionType;
  target: string;
  details: string;
}
