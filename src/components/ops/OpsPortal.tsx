import React, { useEffect, useMemo, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import {
  INITIAL_OPS_AUDIT_LOG,
  INITIAL_OPS_REQUESTS,
  INITIAL_OPS_SKUS,
} from '../../data/opsSeedData';
import type {
  AuditLogItem,
  InventorySku,
  OpsRole,
  OpsSubView,
  RestockRequest,
} from '../../types/portfolio';
import { formatCompactUsd, formatCount } from '../../utils/formatters';
import {
  ROLE_CAPABILITIES,
  applyApprovalDecision,
  formatCurrentOpsTimestamp,
  resolveStockStatus,
} from '../../utils/opsPermissions';
import { ApprovalsQueue } from './ApprovalsQueue';
import { AuditLogPanel } from './AuditLogPanel';
import { InventoryTable } from './InventoryTable';
import { SkuFormModal, type SkuFormValues } from './SkuFormModal';

const LS_OPS_STATE_KEY = 'fielddock_ops_state_v1';

interface OpsPersistedState {
  skus: InventorySku[];
  requests: RestockRequest[];
  logs: AuditLogItem[];
}

function readStoredOpsState(): OpsPersistedState {
  try {
    const raw = localStorage.getItem(LS_OPS_STATE_KEY);
    if (!raw) {
      return {
        skus: INITIAL_OPS_SKUS,
        requests: INITIAL_OPS_REQUESTS,
        logs: INITIAL_OPS_AUDIT_LOG,
      };
    }
    const parsed = JSON.parse(raw) as Partial<OpsPersistedState>;
    if (
      Array.isArray(parsed.skus) &&
      Array.isArray(parsed.requests) &&
      Array.isArray(parsed.logs)
    ) {
      return {
        skus: parsed.skus,
        requests: parsed.requests,
        logs: parsed.logs,
      };
    }
  } catch {
    // ignore corrupt state
  }
  return {
    skus: INITIAL_OPS_SKUS,
    requests: INITIAL_OPS_REQUESTS,
    logs: INITIAL_OPS_AUDIT_LOG,
  };
}

interface OpsPortalProps {
  resetSignal: number;
}

export const OpsPortal: React.FC<OpsPortalProps> = ({ resetSignal }) => {
  const [role, setRole] = useState<OpsRole>('admin');
  const [subView, setSubView] = useState<OpsSubView>('inventory');
  const [skus, setSkus] = useState<InventorySku[]>(() => readStoredOpsState().skus);
  const [requests, setRequests] = useState<RestockRequest[]>(
    () => readStoredOpsState().requests,
  );
  const [logs, setLogs] = useState<AuditLogItem[]>(() => readStoredOpsState().logs);
  const [isSkuModalOpen, setIsSkuModalOpen] = useState(false);
  const [editingSku, setEditingSku] = useState<InventorySku | null>(null);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (resetSignal === 0) return;
    setSkus(INITIAL_OPS_SKUS);
    setRequests(INITIAL_OPS_REQUESTS);
    setLogs(INITIAL_OPS_AUDIT_LOG);
    setRole('admin');
    try {
      localStorage.removeItem(LS_OPS_STATE_KEY);
    } catch {
      // ignore
    }
  }, [resetSignal]);

  useEffect(() => {
    try {
      localStorage.setItem(
        LS_OPS_STATE_KEY,
        JSON.stringify({ skus, requests, logs }),
      );
    } catch {
      // ignore quota error
    }
  }, [skus, requests, logs]);

  const caps = ROLE_CAPABILITIES[role];

  const metrics = useMemo(() => {
    let lowOrOutCount = 0;
    let totalOnHandValue = 0;
    for (const s of skus) {
      const st = resolveStockStatus(s.onHand, s.reorderPoint);
      if (st !== 'healthy') lowOrOutCount += 1;
      totalOnHandValue += s.onHand * s.unitCostUsd;
    }
    const pendingApprovals = requests.filter((r) => r.status === 'pending').length;
    return {
      totalSkus: skus.length,
      lowOrOutCount,
      pendingApprovals,
      totalOnHandValue,
    };
  }, [skus, requests]);

  const flashFeedback = (msg: string) => {
    setStatusFeedback(msg);
    window.setTimeout(() => setStatusFeedback(null), 3200);
  };

  const handleSaveSku = (values: SkuFormValues) => {
    if (!caps.canCreateEditSku) return;
    const nowLabel = formatCurrentOpsTimestamp();

    if (editingSku) {
      setSkus((prev) =>
        prev.map((item) =>
          item.id === editingSku.id
            ? { ...item, ...values, updatedAt: nowLabel }
            : item,
        ),
      );
      setLogs((prev) => [
        {
          id: `aud-${Date.now().toString(36)}`,
          timestamp: nowLabel,
          actorName: caps.actorName,
          actorRole: role,
          action: 'SKU Updated',
          target: values.sku,
          details: `Updated ${values.name} at ${values.warehouse} (${values.onHand} units on hand).`,
        },
        ...prev,
      ]);
      flashFeedback(`Updated ${values.sku} in ${values.warehouse}.`);
    } else {
      const nextItem: InventorySku = {
        id: `sku-${Date.now().toString(36)}`,
        ...values,
        updatedAt: nowLabel,
      };
      setSkus((prev) => [nextItem, ...prev]);
      setLogs((prev) => [
        {
          id: `aud-${Date.now().toString(36)}`,
          timestamp: nowLabel,
          actorName: caps.actorName,
          actorRole: role,
          action: 'SKU Created',
          target: values.sku,
          details: `Created ${values.name} at ${values.warehouse} with ${values.onHand} units.`,
        },
        ...prev,
      ]);
      flashFeedback(`Created SKU ${values.sku}.`);
    }
    setIsSkuModalOpen(false);
    setEditingSku(null);
  };

  const handleAdjustStock = (skuId: string, delta: number) => {
    if (!caps.canAdjustStock) return;
    const target = skus.find((s) => s.id === skuId);
    if (!target) return;
    const nextQty = Math.max(0, target.onHand + delta);
    const actualDelta = nextQty - target.onHand;
    if (actualDelta === 0) return;

    const nowLabel = formatCurrentOpsTimestamp();
    setSkus((prev) =>
      prev.map((s) =>
        s.id === skuId ? { ...s, onHand: nextQty, updatedAt: nowLabel } : s,
      ),
    );
    setLogs((prev) => [
      {
        id: `aud-${Date.now().toString(36)}`,
        timestamp: nowLabel,
        actorName: caps.actorName,
        actorRole: role,
        action: 'Stock Adjusted',
        target: target.sku,
        details: `Cycle count adjustment (${actualDelta > 0 ? '+' : ''}${actualDelta} units) at ${target.warehouse}; new on-hand: ${nextQty}.`,
      },
      ...prev,
    ]);
    flashFeedback(`${target.sku} adjusted to ${nextQty} units.`);
  };

  const handleDeleteSku = (skuId: string) => {
    if (!caps.canDeleteSku) return;
    const target = skus.find((s) => s.id === skuId);
    if (!target) return;
    const nowLabel = formatCurrentOpsTimestamp();

    setSkus((prev) => prev.filter((s) => s.id !== skuId));
    setLogs((prev) => [
      {
        id: `aud-${Date.now().toString(36)}`,
        timestamp: nowLabel,
        actorName: caps.actorName,
        actorRole: role,
        action: 'SKU Deleted',
        target: target.sku,
        details: `Removed ${target.name} from ${target.warehouse}.`,
      },
      ...prev,
    ]);
    flashFeedback(`Deleted SKU ${target.sku}.`);
  };

  const handleDecideApproval = (
    requestId: string,
    decision: 'approved' | 'rejected',
    reason: string,
  ) => {
    const result = applyApprovalDecision({
      requests,
      skus,
      requestId,
      decision,
      reason,
      actorRole: role,
    });
    setRequests(result.requests);
    setSkus(result.skus);
    setLogs((prev) => [result.auditEntry, ...prev]);
    flashFeedback(
      decision === 'approved'
        ? `Restock approved and stock updated.`
        : `Restock rejected and reason recorded.`,
    );
  };

  return (
    <div className="mx-auto max-w-[1400px] space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
      {/* Header + 1-Click Role Switcher */}
      <div className="flex flex-col gap-4 border-b border-[#E4E2DC] pb-5 dark:border-[#273142] lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#1B4D89] dark:text-[#60A5FA]">
            Fielddock Operations · Role-Based Admin Console
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#14171A] sm:text-3xl dark:text-[#E6EDF3]">
            Inventory &amp; Approval Operations
          </h1>
          <p className="mt-1 text-xs text-[#5C636A] dark:text-[#93A1B3]">
            Active session: <strong className="text-[#14171A] dark:text-[#E6EDF3]">{caps.actorName}</strong> ({caps.label}) · 3-Warehouse Network
          </p>
        </div>

        <div className="flex flex-col items-start gap-1.5 sm:items-end">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5C636A] dark:text-[#93A1B3]">
            Switch Role View (RBAC Demo)
          </span>
          <div
            role="group"
            aria-label="Switch active operations role"
            className="inline-flex flex-wrap rounded-md border border-[#E4E2DC] bg-[#FFFFFF] p-0.5 dark:border-[#273142] dark:bg-[#151B24]"
          >
            {(['admin', 'manager', 'staff'] as OpsRole[]).map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={role === r}
                onClick={() => setRole(r)}
                data-testid={`ops-role-${r}`}
                className={`rounded px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  role === r
                    ? 'bg-[#1B4D89] text-white dark:bg-[#2563EB]'
                    : 'text-[#5C636A] hover:text-[#14171A] dark:text-[#93A1B3] dark:hover:text-[#E6EDF3]'
                }`}
              >
                {ROLE_CAPABILITIES[r].label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Explicit RBAC Policy Callout */}
      <div
        data-testid="ops-role-policy-banner"
        className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E4E2DC] bg-[#F1EFE9] px-4 py-3 text-xs dark:border-[#273142] dark:bg-[#151B24]"
      >
        <div className="flex items-start gap-2">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1B4D89] dark:text-[#60A5FA]" aria-hidden="true" />
          <div>
            <span className="font-bold text-[#14171A] dark:text-[#E6EDF3]">
              {caps.label} Permissions:{' '}
            </span>
            <span className="text-[#5C636A] dark:text-[#93A1B3]">{caps.summary}</span>
          </div>
        </div>
      </div>

      {statusFeedback && (
        <div
          role="status"
          className="rounded-md border border-[#0E6B5E]/30 bg-[#0E6B5E]/10 px-4 py-2 text-xs font-semibold text-[#0E6B5E] dark:border-[#2DD4BF]/30 dark:bg-[#2DD4BF]/10 dark:text-[#2DD4BF]"
        >
          {statusFeedback}
        </div>
      )}

      {/* Operations KPI Summary Row (Cost metric hidden for Staff role!) */}
      <section aria-label="Operations summary metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-[#E4E2DC] bg-[#FFFFFF] p-4 dark:border-[#273142] dark:bg-[#151B24]">
          <div className="text-xs font-semibold text-[#5C636A] dark:text-[#93A1B3]">Active SKUs</div>
          <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums">
            {formatCount(metrics.totalSkus)}
          </div>
          <div className="mt-1 text-[11px] text-[#5C636A] dark:text-[#93A1B3]">Across 3 warehouses</div>
        </div>

        <div className="rounded-lg border border-[#E4E2DC] bg-[#FFFFFF] p-4 dark:border-[#273142] dark:bg-[#151B24]">
          <div className="text-xs font-semibold text-[#5C636A] dark:text-[#93A1B3]">Low / Out of Stock Alerts</div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-[#B4432C] tabular-nums dark:text-[#F87171]">
            {formatCount(metrics.lowOrOutCount)}
          </div>
          <div className="mt-1 text-[11px] text-[#5C636A] dark:text-[#93A1B3]">Below reorder safety buffer</div>
        </div>

        <div className="rounded-lg border border-[#E4E2DC] bg-[#FFFFFF] p-4 dark:border-[#273142] dark:bg-[#151B24]">
          <div className="text-xs font-semibold text-[#5C636A] dark:text-[#93A1B3]">Pending Approvals</div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-[#B45309] tabular-nums dark:text-[#FBBF24]">
            {formatCount(metrics.pendingApprovals)}
          </div>
          <div className="mt-1 text-[11px] text-[#5C636A] dark:text-[#93A1B3]">Awaiting manager sign-off</div>
        </div>

        <div
          data-testid="ops-inventory-cost-card"
          className="rounded-lg border border-[#E4E2DC] bg-[#FFFFFF] p-4 dark:border-[#273142] dark:bg-[#151B24]"
        >
          <div className="text-xs font-semibold text-[#5C636A] dark:text-[#93A1B3]">
            Inventory Cost Value
          </div>
          {caps.canViewFinancials ? (
            <>
              <div className="mt-1.5 font-mono text-2xl font-bold text-[#0E6B5E] tabular-nums dark:text-[#2DD4BF]">
                {formatCompactUsd(metrics.totalOnHandValue)}
              </div>
              <div className="mt-1 text-[11px] text-[#5C636A] dark:text-[#93A1B3]">
                Visible to Manager &amp; Admin
              </div>
            </>
          ) : (
            <>
              <div className="mt-1.5 font-mono text-sm font-semibold text-[#5C636A] dark:text-[#93A1B3]">
                Restricted
              </div>
              <div className="mt-1 text-[11px] text-[#5C636A] dark:text-[#93A1B3]">
                Hidden for Warehouse Staff role
              </div>
            </>
          )}
        </div>
      </section>

      {/* Sub-Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Fielddock operations sections"
        className="flex flex-wrap items-center gap-2 border-b border-[#E4E2DC] pb-3 dark:border-[#273142]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={subView === 'inventory'}
          onClick={() => setSubView('inventory')}
          data-testid="ops-tab-inventory"
          className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors ${
            subView === 'inventory'
              ? 'bg-[#1B4D89] text-white dark:bg-[#2563EB]'
              : 'border border-[#E4E2DC] bg-[#FFFFFF] text-[#5C636A] hover:text-[#14171A] dark:border-[#273142] dark:bg-[#151B24] dark:text-[#93A1B3]'
          }`}
        >
          Inventory Ledger ({skus.length})
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={subView === 'approvals'}
          onClick={() => setSubView('approvals')}
          data-testid="ops-tab-approvals"
          className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors ${
            subView === 'approvals'
              ? 'bg-[#1B4D89] text-white dark:bg-[#2563EB]'
              : 'border border-[#E4E2DC] bg-[#FFFFFF] text-[#5C636A] hover:text-[#14171A] dark:border-[#273142] dark:bg-[#151B24] dark:text-[#93A1B3]'
          }`}
        >
          Approval Queue ({metrics.pendingApprovals} pending)
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={subView === 'audit'}
          onClick={() => setSubView('audit')}
          data-testid="ops-tab-audit"
          className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors ${
            subView === 'audit'
              ? 'bg-[#1B4D89] text-white dark:bg-[#2563EB]'
              : 'border border-[#E4E2DC] bg-[#FFFFFF] text-[#5C636A] hover:text-[#14171A] dark:border-[#273142] dark:bg-[#151B24] dark:text-[#93A1B3]'
          }`}
        >
          Audit Log ({logs.length})
        </button>
      </div>

      {subView === 'inventory' && (
        <InventoryTable
          role={role}
          skus={skus}
          onOpenCreate={() => {
            setEditingSku(null);
            setIsSkuModalOpen(true);
          }}
          onOpenEdit={(sku) => {
            setEditingSku(sku);
            setIsSkuModalOpen(true);
          }}
          onAdjustStock={handleAdjustStock}
          onDeleteSku={handleDeleteSku}
        />
      )}

      {subView === 'approvals' && (
        <ApprovalsQueue
          role={role}
          requests={requests}
          onDecide={handleDecideApproval}
        />
      )}

      {subView === 'audit' && <AuditLogPanel role={role} logs={logs} />}

      <SkuFormModal
        isOpen={isSkuModalOpen}
        editingSku={editingSku}
        onClose={() => {
          setIsSkuModalOpen(false);
          setEditingSku(null);
        }}
        onSave={handleSaveSku}
      />
    </div>
  );
};
