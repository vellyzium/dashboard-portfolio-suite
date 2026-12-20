import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type {
  InventoryCategory,
  InventorySku,
  WarehouseName,
} from '../../types/portfolio';

export interface SkuFormValues {
  sku: string;
  name: string;
  warehouse: WarehouseName;
  category: InventoryCategory;
  onHand: number;
  reorderPoint: number;
  unitCostUsd: number;
  unitPriceUsd: number;
  supplier: string;
}

interface SkuFormModalProps {
  isOpen: boolean;
  editingSku: InventorySku | null;
  onClose: () => void;
  onSave: (values: SkuFormValues) => void;
}

const WAREHOUSES: WarehouseName[] = ['Austin Hub', 'Newark Depot', 'Rotterdam Port'];
const CATEGORIES: InventoryCategory[] = [
  'Telemetry Sensors',
  'Power Modules',
  'Field Enclosures',
  'Cabling Kits',
];

export const SkuFormModal: React.FC<SkuFormModalProps> = ({
  isOpen,
  editingSku,
  onClose,
  onSave,
}) => {
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [warehouse, setWarehouse] = useState<WarehouseName>('Austin Hub');
  const [category, setCategory] = useState<InventoryCategory>('Telemetry Sensors');
  const [onHand, setOnHand] = useState('50');
  const [reorderPoint, setReorderPoint] = useState('25');
  const [unitCostUsd, setUnitCostUsd] = useState('40');
  const [unitPriceUsd, setUnitPriceUsd] = useState('75');
  const [supplier, setSupplier] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (editingSku) {
      setSku(editingSku.sku);
      setName(editingSku.name);
      setWarehouse(editingSku.warehouse);
      setCategory(editingSku.category);
      setOnHand(String(editingSku.onHand));
      setReorderPoint(String(editingSku.reorderPoint));
      setUnitCostUsd(String(editingSku.unitCostUsd));
      setUnitPriceUsd(String(editingSku.unitPriceUsd));
      setSupplier(editingSku.supplier);
    } else {
      setSku('');
      setName('');
      setWarehouse('Austin Hub');
      setCategory('Telemetry Sensors');
      setOnHand('40');
      setReorderPoint('20');
      setUnitCostUsd('45');
      setUnitPriceUsd('85');
      setSupplier('Nordic Semi Supply');
    }
    setFormError(null);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, editingSku, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanSku = sku.trim().toUpperCase();
    const cleanName = name.trim();
    const cleanSupplier = supplier.trim();
    const parsedOnHand = Number(onHand);
    const parsedReorder = Number(reorderPoint);
    const parsedCost = Number(unitCostUsd);
    const parsedPrice = Number(unitPriceUsd);

    if (!cleanSku || cleanSku.length < 3) {
      setFormError('SKU code must be at least 3 characters (for example FD-TEL-500).');
      return;
    }
    if (!cleanName) {
      setFormError('Item name is required.');
      return;
    }
    if (!cleanSupplier) {
      setFormError('Supplier name is required.');
      return;
    }
    if (!Number.isFinite(parsedOnHand) || parsedOnHand < 0) {
      setFormError('On Hand quantity must be 0 or greater.');
      return;
    }
    if (!Number.isFinite(parsedReorder) || parsedReorder < 0) {
      setFormError('Reorder point must be 0 or greater.');
      return;
    }
    if (!Number.isFinite(parsedCost) || parsedCost < 0 || !Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setFormError('Unit price must be greater than $0 and cost cannot be negative.');
      return;
    }

    onSave({
      sku: cleanSku,
      name: cleanName,
      warehouse,
      category,
      onHand: Math.round(parsedOnHand),
      reorderPoint: Math.round(parsedReorder),
      unitCostUsd: Math.round(parsedCost),
      unitPriceUsd: Math.round(parsedPrice),
      supplier: cleanSupplier,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D1117]/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sku-modal-title"
      data-testid="ops-sku-modal"
    >
      <div className="w-full max-w-lg rounded-lg border border-[#E4E2DC] bg-[#FFFFFF] text-[#14171A] shadow-xl dark:border-[#273142] dark:bg-[#151B24] dark:text-[#E6EDF3]">
        <div className="flex items-center justify-between border-b border-[#E4E2DC] px-5 py-4 dark:border-[#273142]">
          <h2 id="sku-modal-title" className="text-base font-bold">
            {editingSku ? `Edit SKU: ${editingSku.sku}` : 'Create Inventory SKU'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close SKU form"
            className="rounded-md border border-[#E4E2DC] bg-[#F8F7F4] p-1 text-[#5C636A] hover:text-[#14171A] dark:border-[#273142] dark:bg-[#0D1117] dark:text-[#93A1B3]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {formError && (
            <div
              role="alert"
              className="rounded-md border border-[#B4432C]/30 bg-[#B4432C]/10 px-3.5 py-2 text-xs font-semibold text-[#B4432C] dark:text-[#F87171]"
            >
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="sku-code-input" className="block text-xs font-semibold">
                SKU Code
              </label>
              <input
                id="sku-code-input"
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="FD-TEL-500"
                className="mt-1 w-full rounded-md border border-[#E4E2DC] bg-[#F8F7F4] px-3 py-1.5 font-mono text-xs dark:border-[#273142] dark:bg-[#0D1117]"
              />
            </div>

            <div>
              <label htmlFor="sku-supplier-input" className="block text-xs font-semibold">
                Supplier
              </label>
              <input
                id="sku-supplier-input"
                type="text"
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                placeholder="Nordic Semi Supply"
                className="mt-1 w-full rounded-md border border-[#E4E2DC] bg-[#F8F7F4] px-3 py-1.5 text-xs dark:border-[#273142] dark:bg-[#0D1117]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="sku-name-input" className="block text-xs font-semibold">
              Item Description
            </label>
            <input
              id="sku-name-input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Edge LoRaWAN Telemetry Relay"
              className="mt-1 w-full rounded-md border border-[#E4E2DC] bg-[#F8F7F4] px-3 py-1.5 text-xs dark:border-[#273142] dark:bg-[#0D1117]"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="sku-warehouse-select" className="block text-xs font-semibold">
                Warehouse
              </label>
              <select
                id="sku-warehouse-select"
                value={warehouse}
                onChange={(e) => setWarehouse(e.target.value as WarehouseName)}
                className="mt-1 w-full rounded-md border border-[#E4E2DC] bg-[#F8F7F4] px-3 py-1.5 text-xs dark:border-[#273142] dark:bg-[#0D1117]"
              >
                {WAREHOUSES.map((w) => (
                  <option key={w} value={w}>{w}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="sku-category-select" className="block text-xs font-semibold">
                Category
              </label>
              <select
                id="sku-category-select"
                value={category}
                onChange={(e) => setCategory(e.target.value as InventoryCategory)}
                className="mt-1 w-full rounded-md border border-[#E4E2DC] bg-[#F8F7F4] px-3 py-1.5 text-xs dark:border-[#273142] dark:bg-[#0D1117]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label htmlFor="sku-onhand-input" className="block text-xs font-semibold">
                On Hand
              </label>
              <input
                id="sku-onhand-input"
                type="number"
                min={0}
                value={onHand}
                onChange={(e) => setOnHand(e.target.value)}
                className="mt-1 w-full rounded-md border border-[#E4E2DC] bg-[#F8F7F4] px-3 py-1.5 font-mono text-xs dark:border-[#273142] dark:bg-[#0D1117]"
              />
            </div>

            <div>
              <label htmlFor="sku-reorder-input" className="block text-xs font-semibold">
                Reorder Pt
              </label>
              <input
                id="sku-reorder-input"
                type="number"
                min={0}
                value={reorderPoint}
                onChange={(e) => setReorderPoint(e.target.value)}
                className="mt-1 w-full rounded-md border border-[#E4E2DC] bg-[#F8F7F4] px-3 py-1.5 font-mono text-xs dark:border-[#273142] dark:bg-[#0D1117]"
              />
            </div>

            <div>
              <label htmlFor="sku-cost-input" className="block text-xs font-semibold">
                Unit Cost ($)
              </label>
              <input
                id="sku-cost-input"
                type="number"
                min={0}
                value={unitCostUsd}
                onChange={(e) => setUnitCostUsd(e.target.value)}
                className="mt-1 w-full rounded-md border border-[#E4E2DC] bg-[#F8F7F4] px-3 py-1.5 font-mono text-xs dark:border-[#273142] dark:bg-[#0D1117]"
              />
            </div>

            <div>
              <label htmlFor="sku-price-input" className="block text-xs font-semibold">
                Unit Price ($)
              </label>
              <input
                id="sku-price-input"
                type="number"
                min={1}
                value={unitPriceUsd}
                onChange={(e) => setUnitPriceUsd(e.target.value)}
                className="mt-1 w-full rounded-md border border-[#E4E2DC] bg-[#F8F7F4] px-3 py-1.5 font-mono text-xs dark:border-[#273142] dark:bg-[#0D1117]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-[#E4E2DC] pt-4 dark:border-[#273142]">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-[#E4E2DC] bg-[#FFFFFF] px-3.5 py-1.5 text-xs font-semibold text-[#5C636A] hover:text-[#14171A] dark:border-[#273142] dark:bg-[#0D1117] dark:text-[#93A1B3]"
            >
              Cancel
            </button>
            <button
              type="submit"
              data-testid="ops-sku-save-btn"
              className="rounded-md bg-[#1B4D89] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#163F70] dark:bg-[#2563EB]"
            >
              {editingSku ? 'Save Changes' : 'Create SKU'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
