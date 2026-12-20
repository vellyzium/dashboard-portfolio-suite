import React, { useState } from 'react';
import { Download, Minus, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import type {
  InventorySku,
  OpsRole,
  StockStatus,
  WarehouseName,
} from '../../types/portfolio';
import { buildCsv, formatCount, formatPercent, formatUsd, triggerCsvDownload } from '../../utils/formatters';
import { ROLE_CAPABILITIES, resolveStockStatus } from '../../utils/opsPermissions';

interface InventoryTableProps {
  role: OpsRole;
  skus: InventorySku[];
  onOpenCreate: () => void;
  onOpenEdit: (sku: InventorySku) => void;
  onAdjustStock: (skuId: string, delta: number) => void;
  onDeleteSku: (skuId: string) => void;
}

const WAREHOUSE_OPTIONS: Array<'all' | WarehouseName> = [
  'all',
  'Austin Hub',
  'Newark Depot',
  'Rotterdam Port',
];

const STATUS_BADGE: Record<StockStatus, { label: string; cls: string }> = {
  healthy: {
    label: 'Healthy',
    cls: 'bg-[#0E6B5E]/12 text-[#0E6B5E] dark:bg-[#2DD4BF]/15 dark:text-[#2DD4BF]',
  },
  low: {
    label: 'Low Stock',
    cls: 'bg-[#B45309]/12 text-[#B45309] dark:bg-[#FBBF24]/15 dark:text-[#FBBF24]',
  },
  out: {
    label: 'Out of Stock',
    cls: 'bg-[#B4432C]/12 text-[#B4432C] dark:bg-[#F87171]/15 dark:text-[#F87171]',
  },
};

export const InventoryTable: React.FC<InventoryTableProps> = ({
  role,
  skus,
  onOpenCreate,
  onOpenEdit,
  onAdjustStock,
  onDeleteSku,
}) => {
  const caps = ROLE_CAPABILITIES[role];
  const [searchQuery, setSearchQuery] = useState('');
  const [warehouseFilter, setWarehouseFilter] = useState<'all' | WarehouseName>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | StockStatus>('all');
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [exportNote, setExportNote] = useState<string | null>(null);

  const visibleSkus = skus.filter((item) => {
    if (warehouseFilter !== 'all' && item.warehouse !== warehouseFilter) return false;
    const status = resolveStockStatus(item.onHand, item.reorderPoint);
    if (statusFilter !== 'all' && status !== statusFilter) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      item.sku.toLowerCase().includes(q) ||
      item.name.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.supplier.toLowerCase().includes(q)
    );
  });

  const handleExportCsv = () => {
    const headers = caps.canViewFinancials
      ? ['SKU', 'Item Name', 'Warehouse', 'Category', 'On Hand', 'Reorder Point', 'Unit Cost (USD)', 'Unit Price (USD)', 'Margin %', 'Supplier']
      : ['SKU', 'Item Name', 'Warehouse', 'Category', 'On Hand', 'Reorder Point', 'Unit Price (USD)', 'Supplier'];

    const rows = visibleSkus.map((item) => {
      const marginPct =
        item.unitPriceUsd > 0
          ? (((item.unitPriceUsd - item.unitCostUsd) / item.unitPriceUsd) * 100).toFixed(1)
          : '0.0';
      return caps.canViewFinancials
        ? [
            item.sku,
            item.name,
            item.warehouse,
            item.category,
            item.onHand,
            item.reorderPoint,
            item.unitCostUsd,
            item.unitPriceUsd,
            `${marginPct}%`,
            item.supplier,
          ]
        : [
            item.sku,
            item.name,
            item.warehouse,
            item.category,
            item.onHand,
            item.reorderPoint,
            item.unitPriceUsd,
            item.supplier,
          ];
    });

    triggerCsvDownload(`fielddock-inventory-${role}.csv`, buildCsv(headers, rows));
    setExportNote(`Exported ${visibleSkus.length} SKUs to CSV (${caps.label} view).`);
    window.setTimeout(() => setExportNote(null), 3000);
  };

  return (
    <section
      aria-label="Inventory ledger"
      className="space-y-4 rounded-lg border border-[#E4E2DC] bg-[#FFFFFF] p-5 dark:border-[#273142] dark:bg-[#151B24]"
    >
      {/* Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <label htmlFor="ops-sku-search" className="sr-only">
              Search inventory SKUs
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5C636A] dark:text-[#93A1B3]"
              aria-hidden="true"
            />
            <input
              id="ops-sku-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search SKU, item, supplier..."
              className="w-full rounded-md border border-[#E4E2DC] bg-[#F8F7F4] py-1.5 pl-8 pr-8 text-xs text-[#14171A] placeholder:text-[#5C636A] dark:border-[#273142] dark:bg-[#0D1117] dark:text-[#E6EDF3] dark:placeholder:text-[#93A1B3]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear SKU search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[#5C636A] hover:text-[#14171A] dark:text-[#93A1B3] dark:hover:text-[#E6EDF3]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <label htmlFor="ops-warehouse-filter" className="sr-only">
              Filter by warehouse
            </label>
            <select
              id="ops-warehouse-filter"
              value={warehouseFilter}
              onChange={(e) => setWarehouseFilter(e.target.value as 'all' | WarehouseName)}
              className="rounded-md border border-[#E4E2DC] bg-[#F8F7F4] px-2.5 py-1.5 text-xs font-semibold text-[#14171A] dark:border-[#273142] dark:bg-[#0D1117] dark:text-[#E6EDF3]"
            >
              {WAREHOUSE_OPTIONS.map((w) => (
                <option key={w} value={w}>
                  {w === 'all' ? 'All Warehouses' : w}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <label htmlFor="ops-status-filter" className="sr-only">
              Filter by stock status
            </label>
            <select
              id="ops-status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | StockStatus)}
              className="rounded-md border border-[#E4E2DC] bg-[#F8F7F4] px-2.5 py-1.5 text-xs font-semibold text-[#14171A] dark:border-[#273142] dark:bg-[#0D1117] dark:text-[#E6EDF3]"
            >
              <option value="all">All Stock Levels</option>
              <option value="healthy">Healthy</option>
              <option value="low">Low Stock</option>
              <option value="out">Out of Stock</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={visibleSkus.length === 0}
            data-testid="ops-export-csv-btn"
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E4E2DC] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#14171A] hover:bg-[#F1EFE9] disabled:opacity-50 dark:border-[#273142] dark:bg-[#0D1117] dark:text-[#E6EDF3] dark:hover:bg-[#1D2532]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </button>

          {caps.canCreateEditSku && (
            <button
              type="button"
              onClick={onOpenCreate}
              data-testid="ops-add-sku-btn"
              className="inline-flex items-center gap-1.5 rounded-md bg-[#1B4D89] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#163F70] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add SKU</span>
            </button>
          )}
        </div>
      </div>

      {exportNote && (
        <div
          role="status"
          className="rounded-md border border-[#0E6B5E]/30 bg-[#0E6B5E]/10 px-3.5 py-2 text-xs font-semibold text-[#0E6B5E] dark:border-[#2DD4BF]/30 dark:bg-[#2DD4BF]/10 dark:text-[#2DD4BF]"
        >
          {exportNote}
        </div>
      )}

      {/* Table */}
      {visibleSkus.length === 0 ? (
        <div className="rounded-md border border-[#E4E2DC] bg-[#F8F7F4] px-4 py-10 text-center dark:border-[#273142] dark:bg-[#0D1117]">
          <p className="text-sm font-semibold text-[#14171A] dark:text-[#E6EDF3]">
            No SKUs match the active filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setWarehouseFilter('all');
              setStatusFilter('all');
            }}
            className="mt-3 rounded-md bg-[#1B4D89] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#163F70] dark:bg-[#2563EB]"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-md border border-[#E4E2DC] dark:border-[#273142]">
          <table className="w-full min-w-[780px] border-collapse text-left text-xs">
            <thead className="bg-[#F8F7F4] font-semibold text-[#5C636A] dark:bg-[#0D1117] dark:text-[#93A1B3]">
              <tr>
                <th scope="col" className="px-3.5 py-2.5">SKU &amp; Item</th>
                <th scope="col" className="px-3.5 py-2.5">Warehouse</th>
                <th scope="col" className="px-3.5 py-2.5 text-right">Stock / Reorder</th>
                <th scope="col" className="px-3.5 py-2.5 text-right">Unit Price</th>
                {caps.canViewFinancials && (
                  <th
                    scope="col"
                    data-testid="ops-financial-col-header"
                    className="px-3.5 py-2.5 text-right"
                  >
                    Unit Cost / Margin
                  </th>
                )}
                <th scope="col" className="px-3.5 py-2.5">Status</th>
                <th scope="col" className="px-3.5 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E2DC] dark:divide-[#273142]">
              {visibleSkus.map((item) => {
                const status = resolveStockStatus(item.onHand, item.reorderPoint);
                const badge = STATUS_BADGE[status];
                const marginPct =
                  item.unitPriceUsd > 0
                    ? ((item.unitPriceUsd - item.unitCostUsd) / item.unitPriceUsd) * 100
                    : 0;
                const isConfirmingDelete = pendingDeleteId === item.id;

                return (
                  <tr
                    key={item.id}
                    data-testid={`ops-sku-row-${item.sku}`}
                    className="hover:bg-[#F8F7F4] dark:hover:bg-[#1D2532]/60"
                  >
                    <td className="px-3.5 py-3">
                      <div className="font-mono text-[11px] font-semibold text-[#1B4D89] dark:text-[#60A5FA]">
                        {item.sku}
                      </div>
                      <div className="font-semibold text-[#14171A] dark:text-[#E6EDF3]">
                        {item.name}
                      </div>
                      <div className="text-[11px] text-[#5C636A] dark:text-[#93A1B3]">
                        {item.category} · {item.supplier}
                      </div>
                    </td>
                    <td className="px-3.5 py-3 text-[#5C636A] dark:text-[#93A1B3]">
                      {item.warehouse}
                    </td>
                    <td className="px-3.5 py-3 text-right font-mono tabular-nums">
                      <div className="font-bold text-[#14171A] dark:text-[#E6EDF3]">
                        {formatCount(item.onHand)} units
                      </div>
                      <div className="text-[11px] text-[#5C636A] dark:text-[#93A1B3]">
                        Reorder at {formatCount(item.reorderPoint)}
                      </div>
                    </td>
                    <td className="px-3.5 py-3 text-right font-mono font-semibold tabular-nums">
                      {formatUsd(item.unitPriceUsd)}
                    </td>
                    {caps.canViewFinancials && (
                      <td
                        data-testid={`ops-financial-cell-${item.sku}`}
                        className="px-3.5 py-3 text-right font-mono tabular-nums"
                      >
                        <div className="font-semibold text-[#14171A] dark:text-[#E6EDF3]">
                          {formatUsd(item.unitCostUsd)}
                        </div>
                        <div className="text-[11px] text-[#0E6B5E] dark:text-[#2DD4BF]">
                          {formatPercent(marginPct)} margin
                        </div>
                      </td>
                    )}
                    <td className="px-3.5 py-3 whitespace-nowrap">
                      <span className={`inline-block rounded px-2 py-0.5 text-[11px] font-semibold ${badge.cls}`}>
                        {badge.label}
                      </span>
                    </td>
                    <td className="px-3.5 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        {caps.canAdjustStock && (
                          <>
                            <button
                              type="button"
                              onClick={() => onAdjustStock(item.id, -10)}
                              disabled={item.onHand <= 0}
                              aria-label={`Decrease ${item.sku} stock by 10`}
                              title="Cycle count -10 units"
                              className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#E4E2DC] bg-[#F8F7F4] text-[#14171A] hover:bg-[#F1EFE9] disabled:opacity-40 dark:border-[#273142] dark:bg-[#0D1117] dark:text-[#E6EDF3] dark:hover:bg-[#1D2532]"
                            >
                              <Minus className="h-3 w-3" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onAdjustStock(item.id, 10)}
                              aria-label={`Increase ${item.sku} stock by 10`}
                              title="Cycle count +10 units"
                              className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#E4E2DC] bg-[#F8F7F4] text-[#14171A] hover:bg-[#F1EFE9] dark:border-[#273142] dark:bg-[#0D1117] dark:text-[#E6EDF3] dark:hover:bg-[#1D2532]"
                            >
                              <Plus className="h-3 w-3" aria-hidden="true" />
                            </button>
                          </>
                        )}

                        {caps.canCreateEditSku && (
                          <button
                            type="button"
                            onClick={() => onOpenEdit(item)}
                            aria-label={`Edit ${item.sku}`}
                            title="Edit SKU details"
                            data-testid={`ops-edit-sku-${item.sku}`}
                            className="inline-flex h-7 items-center gap-1 rounded border border-[#E4E2DC] bg-[#FFFFFF] px-2 text-[11px] font-semibold text-[#14171A] hover:border-[#1B4D89] hover:text-[#1B4D89] dark:border-[#273142] dark:bg-[#0D1117] dark:text-[#E6EDF3]"
                          >
                            <Pencil className="h-3 w-3" aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                        )}

                        {caps.canDeleteSku && (
                          isConfirmingDelete ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteSku(item.id);
                                  setPendingDeleteId(null);
                                }}
                                data-testid={`ops-confirm-delete-${item.sku}`}
                                className="rounded bg-[#B4432C] px-2 py-1 text-[11px] font-semibold text-white hover:bg-[#933522]"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setPendingDeleteId(null)}
                                className="rounded border border-[#E4E2DC] px-2 py-1 text-[11px] font-semibold text-[#5C636A] dark:border-[#273142] dark:text-[#93A1B3]"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setPendingDeleteId(item.id)}
                              aria-label={`Delete ${item.sku}`}
                              title="Delete SKU (Admin only)"
                              data-testid={`ops-delete-sku-${item.sku}`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#B4432C]/30 bg-[#B4432C]/10 text-[#B4432C] hover:bg-[#B4432C]/20 dark:border-[#F87171]/30 dark:text-[#F87171]"
                            >
                              <Trash2 className="h-3 w-3" aria-hidden="true" />
                            </button>
                          )
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
