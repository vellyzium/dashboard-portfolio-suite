import type {
  AuditLogItem,
  InventorySku,
  OpsRole,
  RestockRequest,
  StockStatus,
} from '../types/portfolio';

export interface OpsRoleCapabilities {
  label: string;
  actorName: string;
  summary: string;
  canViewFinancials: boolean;
  canCreateEditSku: boolean;
  canDeleteSku: boolean;
  canApproveRequests: boolean;
  canAdjustStock: boolean;
  canExportAudit: boolean;
}

export const ROLE_CAPABILITIES: Record<OpsRole, OpsRoleCapabilities> = {
  admin: {
    label: 'Admin',
    actorName: 'E. Vance',
    summary:
      'Full system governance: view unit costs & margins, create/edit/delete SKUs, decide restock approvals, and export audit logs.',
    canViewFinancials: true,
    canCreateEditSku: true,
    canDeleteSku: true,
    canApproveRequests: true,
    canAdjustStock: true,
    canExportAudit: true,
  },
  manager: {
    label: 'Ops Manager',
    actorName: 'D. Chen',
    summary:
      'Operations & margin oversight: view costs/margins, add or edit SKUs, approve or reject restock requests, and export audit logs. SKU deletion is restricted to Admin.',
    canViewFinancials: true,
    canCreateEditSku: true,
    canDeleteSku: false,
    canApproveRequests: true,
    canAdjustStock: true,
    canExportAudit: true,
  },
  staff: {
    label: 'Warehouse Staff',
    actorName: 'K. Okafor',
    summary:
      'Floor stock control only: view quantities and adjust cycle counts (+10 / -10). Unit cost, margin columns, approvals, and SKU delete/edit are restricted.',
    canViewFinancials: false,
    canCreateEditSku: false,
    canDeleteSku: false,
    canApproveRequests: false,
    canAdjustStock: true,
    canExportAudit: false,
  },
};

export function resolveStockStatus(onHand: number, reorderPoint: number): StockStatus {
  if (onHand <= 0) return 'out';
  if (onHand <= reorderPoint) return 'low';
  return 'healthy';
}

export function formatCurrentOpsTimestamp(): string {
  const now = new Date();
  const formatted = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(now);
  return formatted.replace(',', '');
}

export function applyApprovalDecision(params: {
  requests: RestockRequest[];
  skus: InventorySku[];
  requestId: string;
  decision: 'approved' | 'rejected';
  reason: string;
  actorRole: OpsRole;
  timestamp?: string;
}): {
  requests: RestockRequest[];
  skus: InventorySku[];
  auditEntry: AuditLogItem;
} {
  const caps = ROLE_CAPABILITIES[params.actorRole];
  if (!caps.canApproveRequests) {
    throw new Error(`${caps.label} role is not permitted to decide restock requests.`);
  }

  const target = params.requests.find((r) => r.id === params.requestId);
  if (!target) {
    throw new Error('Restock request not found.');
  }
  if (target.status !== 'pending') {
    throw new Error('This request has already been decided.');
  }

  const cleanReason = params.reason.trim();
  if (params.decision === 'rejected' && !cleanReason) {
    throw new Error('A written rejection reason is required before rejecting.');
  }

  const finalReason =
    cleanReason || 'Approved for replenishment per standard warehouse reorder SLA.';
  const decidedAt = params.timestamp ?? formatCurrentOpsTimestamp();

  const updatedRequests = params.requests.map((r) =>
    r.id === params.requestId
      ? {
          ...r,
          status: params.decision,
          decidedBy: `${caps.actorName} (${caps.label})`,
          decidedAt,
          decisionReason: finalReason,
        }
      : r,
  );

  const updatedSkus =
    params.decision === 'approved'
      ? params.skus.map((sku) =>
          sku.id === target.skuId
            ? {
                ...sku,
                onHand: sku.onHand + target.quantity,
                updatedAt: decidedAt,
              }
            : sku,
        )
      : params.skus;

  const auditEntry: AuditLogItem = {
    id: `aud-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: decidedAt,
    actorName: caps.actorName,
    actorRole: params.actorRole,
    action: params.decision === 'approved' ? 'Restock Approved' : 'Restock Rejected',
    target: `${target.id.toUpperCase()} · ${target.skuCode}`,
    details:
      params.decision === 'approved'
        ? `+${target.quantity} units approved for ${target.warehouse}. Reason: ${finalReason}`
        : `Rejected ${target.quantity}-unit order for ${target.warehouse}. Reason: ${finalReason}`,
  };

  return {
    requests: updatedRequests,
    skus: updatedSkus,
    auditEntry,
  };
}
