import React, { useState } from 'react';
import { Download, Search, X } from 'lucide-react';
import type { AuditLogItem, OpsRole } from '../../types/portfolio';
import { buildCsv, triggerCsvDownload } from '../../utils/formatters';
import { ROLE_CAPABILITIES } from '../../utils/opsPermissions';

interface AuditLogPanelProps {
  role: OpsRole;
  logs: AuditLogItem[];
}

export const AuditLogPanel: React.FC<AuditLogPanelProps> = ({ role, logs }) => {
  const caps = ROLE_CAPABILITIES[role];
  const [query, setQuery] = useState('');
  const [actionFilter, setActionFilter] = useState<'all' | 'approvals' | 'inventory'>('all');

  const filteredLogs = logs.filter((entry) => {
    if (
      actionFilter === 'approvals' &&
      entry.action !== 'Restock Approved' &&
      entry.action !== 'Restock Rejected'
    ) {
      return false;
    }
    if (
      actionFilter === 'inventory' &&
      entry.action !== 'SKU Created' &&
      entry.action !== 'SKU Updated' &&
      entry.action !== 'SKU Deleted' &&
      entry.action !== 'Stock Adjusted'
    ) {
      return false;
    }
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      entry.actorName.toLowerCase().includes(q) ||
      entry.target.toLowerCase().includes(q) ||
      entry.details.toLowerCase().includes(q) ||
      entry.action.toLowerCase().includes(q)
    );
  });

  const handleExportAuditCsv = () => {
    const csv = buildCsv(
      ['Timestamp', 'Actor', 'Role', 'Action', 'Target', 'Details'],
      filteredLogs.map((l) => [
        l.timestamp,
        l.actorName,
        l.actorRole,
        l.action,
        l.target,
        l.details,
      ]),
    );
    triggerCsvDownload('fielddock-audit-log.csv', csv);
  };

  return (
    <section
      aria-label="Operations audit log"
      className="space-y-4 rounded-lg border border-[#E4E2DC] bg-[#FFFFFF] p-5 dark:border-[#273142] dark:bg-[#151B24]"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold tracking-tight text-[#14171A] dark:text-[#E6EDF3]">
            Immutable Operations Audit Log
          </h2>
          <p className="text-xs text-[#5C636A] dark:text-[#93A1B3]">
            Every SKU create/update/delete, cycle count adjustment, and approval decision is recorded chronologically.
          </p>
        </div>

        {caps.canExportAudit ? (
          <button
            type="button"
            onClick={handleExportAuditCsv}
            disabled={filteredLogs.length === 0}
            data-testid="ops-export-audit-btn"
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E4E2DC] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#14171A] hover:bg-[#F1EFE9] disabled:opacity-50 dark:border-[#273142] dark:bg-[#0D1117] dark:text-[#E6EDF3]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export Audit CSV</span>
          </button>
        ) : (
          <span className="rounded border border-[#E4E2DC] bg-[#F8F7F4] px-2.5 py-1 font-mono text-[11px] text-[#5C636A] dark:border-[#273142] dark:bg-[#0D1117] dark:text-[#93A1B3]">
            Export restricted to Manager / Admin
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="relative w-full sm:w-72">
          <label htmlFor="ops-audit-search" className="sr-only">
            Filter audit log entries
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5C636A] dark:text-[#93A1B3]"
            aria-hidden="true"
          />
          <input
            id="ops-audit-search"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search actor, SKU, or reason..."
            className="w-full rounded-md border border-[#E4E2DC] bg-[#F8F7F4] py-1.5 pl-8 pr-8 text-xs dark:border-[#273142] dark:bg-[#0D1117]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear audit search"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[#5C636A]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {(
            [
              { id: 'all', label: 'All Events' },
              { id: 'approvals', label: 'Approvals' },
              { id: 'inventory', label: 'Inventory & Stock' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={actionFilter === f.id}
              onClick={() => setActionFilter(f.id)}
              className={`rounded-md border px-2.5 py-1 text-xs font-semibold ${
                actionFilter === f.id
                  ? 'border-[#1B4D89] bg-[#1B4D89] text-white dark:border-[#2563EB] dark:bg-[#2563EB]'
                  : 'border-[#E4E2DC] bg-[#F8F7F4] text-[#5C636A] dark:border-[#273142] dark:bg-[#0D1117] dark:text-[#93A1B3]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto rounded-md border border-[#E4E2DC] dark:border-[#273142]">
        <table className="w-full min-w-[700px] border-collapse text-left text-xs">
          <thead className="bg-[#F8F7F4] font-semibold text-[#5C636A] dark:bg-[#0D1117] dark:text-[#93A1B3]">
            <tr>
              <th scope="col" className="px-3.5 py-2.5">Timestamp</th>
              <th scope="col" className="px-3.5 py-2.5">Actor</th>
              <th scope="col" className="px-3.5 py-2.5">Action</th>
              <th scope="col" className="px-3.5 py-2.5">Target</th>
              <th scope="col" className="px-3.5 py-2.5">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E2DC] dark:divide-[#273142]">
            {filteredLogs.map((entry) => {
              const badgeCls =
                entry.action === 'Restock Approved' || entry.action === 'SKU Created'
                  ? 'bg-[#0E6B5E]/12 text-[#0E6B5E] dark:bg-[#2DD4BF]/15 dark:text-[#2DD4BF]'
                  : entry.action === 'Restock Rejected' || entry.action === 'SKU Deleted'
                    ? 'bg-[#B4432C]/12 text-[#B4432C] dark:bg-[#F87171]/15 dark:text-[#F87171]'
                    : 'bg-[#1B4D89]/12 text-[#1B4D89] dark:bg-[#60A5FA]/15 dark:text-[#60A5FA]';

              return (
                <tr key={entry.id}>
                  <td className="px-3.5 py-2.5 font-mono text-[11px] text-[#5C636A] whitespace-nowrap tabular-nums dark:text-[#93A1B3]">
                    {entry.timestamp}
                  </td>
                  <td className="px-3.5 py-2.5 whitespace-nowrap">
                    <span className="font-semibold">{entry.actorName}</span>{' '}
                    <span className="rounded bg-[#F1EFE9] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#5C636A] dark:bg-[#1D2532] dark:text-[#93A1B3]">
                      {entry.actorRole}
                    </span>
                  </td>
                  <td className="px-3.5 py-2.5 whitespace-nowrap">
                    <span className={`inline-block rounded px-2 py-0.5 text-[11px] font-semibold ${badgeCls}`}>
                      {entry.action}
                    </span>
                  </td>
                  <td className="px-3.5 py-2.5 font-mono text-[11px] font-semibold whitespace-nowrap">
                    {entry.target}
                  </td>
                  <td className="px-3.5 py-2.5 text-[#5C636A] dark:text-[#93A1B3]">
                    {entry.details}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
};
