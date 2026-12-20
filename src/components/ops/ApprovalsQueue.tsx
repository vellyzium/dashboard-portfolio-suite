import React, { useEffect, useState } from 'react';
import { Ban, CheckCircle2, Clock, X } from 'lucide-react';
import type { ApprovalStatus, OpsRole, RestockRequest } from '../../types/portfolio';
import { formatCount, formatUsd } from '../../utils/formatters';
import { ROLE_CAPABILITIES } from '../../utils/opsPermissions';

interface ApprovalsQueueProps {
  role: OpsRole;
  requests: RestockRequest[];
  onDecide: (
    requestId: string,
    decision: 'approved' | 'rejected',
    reason: string,
  ) => void;
}

export const ApprovalsQueue: React.FC<ApprovalsQueueProps> = ({
  role,
  requests,
  onDecide,
}) => {
  const caps = ROLE_CAPABILITIES[role];
  const [statusFilter, setStatusFilter] = useState<'all' | ApprovalStatus>('all');
  const [decisionDraft, setDecisionDraft] = useState<{
    request: RestockRequest;
    decision: 'approved' | 'rejected';
  } | null>(null);
  const [reasonInput, setReasonInput] = useState('');
  const [decisionError, setDecisionError] = useState<string | null>(null);

  useEffect(() => {
    if (!decisionDraft) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDecisionDraft(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [decisionDraft]);

  const counts = {
    all: requests.length,
    pending: requests.filter((r) => r.status === 'pending').length,
    approved: requests.filter((r) => r.status === 'approved').length,
    rejected: requests.filter((r) => r.status === 'rejected').length,
  };

  const visibleRequests =
    statusFilter === 'all'
      ? requests
      : requests.filter((r) => r.status === statusFilter);

  const openDecisionModal = (
    request: RestockRequest,
    decision: 'approved' | 'rejected',
  ) => {
    setDecisionDraft({ request, decision });
    setReasonInput(
      decision === 'approved'
        ? 'Approved for replenishment per standard warehouse reorder SLA.'
        : '',
    );
    setDecisionError(null);
  };

  const handleConfirmDecision = (e: React.FormEvent) => {
    e.preventDefault();
    if (!decisionDraft) return;
    if (decisionDraft.decision === 'rejected' && !reasonInput.trim()) {
      setDecisionError('A written rejection reason is required so warehouse staff know why.');
      return;
    }
    try {
      onDecide(decisionDraft.request.id, decisionDraft.decision, reasonInput.trim());
      setDecisionDraft(null);
    } catch (err) {
      setDecisionError(
        err instanceof Error ? err.message : 'Unable to save decision.',
      );
    }
  };

  return (
    <section
      aria-label="Restock approval workflow"
      className="space-y-4 rounded-lg border border-[#E4E2DC] bg-[#FFFFFF] p-5 dark:border-[#273142] dark:bg-[#151B24]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold tracking-tight text-[#14171A] dark:text-[#E6EDF3]">
            Purchase &amp; Restock Approval Queue
          </h2>
          <p className="text-xs text-[#5C636A] dark:text-[#93A1B3]">
            Approving immediately adds requested units to warehouse stock. Rejections record a mandatory decision reason.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter approvals by status">
          {(
            [
              { id: 'all', label: `All (${counts.all})` },
              { id: 'pending', label: `Pending (${counts.pending})` },
              { id: 'approved', label: `Approved (${counts.approved})` },
              { id: 'rejected', label: `Rejected (${counts.rejected})` },
            ] as const
          ).map((pill) => (
            <button
              key={pill.id}
              type="button"
              aria-pressed={statusFilter === pill.id}
              onClick={() => setStatusFilter(pill.id)}
              data-testid={`ops-approvals-filter-${pill.id}`}
              className={`rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                statusFilter === pill.id
                  ? 'border-[#1B4D89] bg-[#1B4D89] text-white dark:border-[#2563EB] dark:bg-[#2563EB]'
                  : 'border-[#E4E2DC] bg-[#F8F7F4] text-[#5C636A] hover:text-[#14171A] dark:border-[#273142] dark:bg-[#0D1117] dark:text-[#93A1B3]'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {visibleRequests.map((req) => {
          const isPending = req.status === 'pending';
          const isApproved = req.status === 'approved';
          const badgeCls = isPending
            ? 'bg-[#B45309]/12 text-[#B45309] dark:bg-[#FBBF24]/15 dark:text-[#FBBF24]'
            : isApproved
              ? 'bg-[#0E6B5E]/12 text-[#0E6B5E] dark:bg-[#2DD4BF]/15 dark:text-[#2DD4BF]'
              : 'bg-[#B4432C]/12 text-[#B4432C] dark:bg-[#F87171]/15 dark:text-[#F87171]';

          return (
            <article
              key={req.id}
              data-testid={`ops-approval-card-${req.id}`}
              className="flex flex-col justify-between space-y-3 rounded-lg border border-[#E4E2DC] bg-[#F8F7F4] p-4 dark:border-[#273142] dark:bg-[#0D1117]"
            >
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="font-mono text-[11px] font-semibold text-[#1B4D89] dark:text-[#60A5FA]">
                      {req.id.toUpperCase()} · {req.skuCode} · {req.warehouse}
                    </div>
                    <h3 className="mt-0.5 text-sm font-bold text-[#14171A] dark:text-[#E6EDF3]">
                      {req.skuName}
                    </h3>
                  </div>

                  <span className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold ${badgeCls}`}>
                    {isPending ? (
                      <Clock className="h-3 w-3" aria-hidden="true" />
                    ) : isApproved ? (
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      <Ban className="h-3 w-3" aria-hidden="true" />
                    )}
                    <span className="capitalize">{req.status}</span>
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs tabular-nums">
                  <span>
                    Qty: <strong>+{formatCount(req.quantity)} units</strong>
                  </span>
                  {caps.canViewFinancials && (
                    <span>
                      Est. Cost: <strong>{formatUsd(req.estimatedCostUsd)}</strong>
                    </span>
                  )}
                </div>

                <p className="mt-2 text-xs leading-relaxed text-[#5C636A] dark:text-[#93A1B3]">
                  <strong className="font-semibold text-[#14171A] dark:text-[#E6EDF3]">
                    Request Note ({req.requestedBy}):{' '}
                  </strong>
                  {req.businessReason}
                </p>
              </div>

              {isPending ? (
                caps.canApproveRequests ? (
                  <div className="flex flex-wrap items-center gap-2 border-t border-[#E4E2DC] pt-3 dark:border-[#273142]">
                    <button
                      type="button"
                      onClick={() => openDecisionModal(req, 'approved')}
                      data-testid={`ops-approve-btn-${req.id}`}
                      className="rounded-md bg-[#0E6B5E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0A5349] dark:bg-[#0D9488]"
                    >
                      Approve Restock
                    </button>
                    <button
                      type="button"
                      onClick={() => openDecisionModal(req, 'rejected')}
                      data-testid={`ops-reject-btn-${req.id}`}
                      className="rounded-md border border-[#B4432C]/40 bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#B4432C] hover:bg-[#B4432C]/10 dark:border-[#F87171]/40 dark:bg-[#151B24] dark:text-[#F87171]"
                    >
                      Reject with Reason
                    </button>
                  </div>
                ) : (
                  <div className="border-t border-[#E4E2DC] pt-2.5 text-[11px] font-medium text-[#5C636A] dark:border-[#273142] dark:text-[#93A1B3]">
                    Pending review by Ops Manager or Admin.
                  </div>
                )
              ) : (
                <div className="rounded-md border border-[#E4E2DC] bg-[#FFFFFF] px-3 py-2.5 text-xs dark:border-[#273142] dark:bg-[#151B24]">
                  <div className="font-mono text-[11px] text-[#5C636A] dark:text-[#93A1B3]">
                    {req.decidedBy} · {req.decidedAt}
                  </div>
                  <p className="mt-1 text-[#14171A] dark:text-[#E6EDF3]">
                    <strong className="font-semibold">Decision Reason: </strong>
                    {req.decisionReason}
                  </p>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* Decision Modal */}
      {decisionDraft && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D1117]/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="approval-decision-title"
          data-testid="ops-decision-modal"
        >
          <div className="w-full max-w-md rounded-lg border border-[#E4E2DC] bg-[#FFFFFF] text-[#14171A] shadow-xl dark:border-[#273142] dark:bg-[#151B24] dark:text-[#E6EDF3]">
            <div className="flex items-center justify-between border-b border-[#E4E2DC] px-5 py-3.5 dark:border-[#273142]">
              <h3 id="approval-decision-title" className="text-sm font-bold">
                {decisionDraft.decision === 'approved'
                  ? `Approve Restock (${decisionDraft.request.skuCode})`
                  : `Reject Restock (${decisionDraft.request.skuCode})`}
              </h3>
              <button
                type="button"
                onClick={() => setDecisionDraft(null)}
                aria-label="Close decision modal"
                className="rounded border border-[#E4E2DC] p-1 text-[#5C636A] dark:border-[#273142] dark:text-[#93A1B3]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleConfirmDecision} className="space-y-4 p-5">
              <div className="rounded-md border border-[#E4E2DC] bg-[#F8F7F4] px-3 py-2.5 text-xs dark:border-[#273142] dark:bg-[#0D1117]">
                <strong>{decisionDraft.request.skuName}</strong> · +{formatCount(decisionDraft.request.quantity)} units for {decisionDraft.request.warehouse}
              </div>

              {decisionError && (
                <div
                  role="alert"
                  className="rounded-md border border-[#B4432C]/30 bg-[#B4432C]/10 px-3 py-2 text-xs font-semibold text-[#B4432C] dark:text-[#F87171]"
                >
                  {decisionError}
                </div>
              )}

              <div>
                <label htmlFor="decision-reason-textarea" className="block text-xs font-semibold">
                  {decisionDraft.decision === 'rejected'
                    ? 'Rejection Reason (Required)'
                    : 'Approval Note (Optional)'}
                </label>
                <textarea
                  id="decision-reason-textarea"
                  rows={3}
                  value={reasonInput}
                  onChange={(e) => setReasonInput(e.target.value)}
                  placeholder={
                    decisionDraft.decision === 'rejected'
                      ? 'Explain why this order is rejected (e.g., over-buffered warehouse stock or supplier freeze)...'
                      : 'Optional note for receiving dock...'
                  }
                  className="mt-1 w-full rounded-md border border-[#E4E2DC] bg-[#F8F7F4] px-3 py-2 text-xs dark:border-[#273142] dark:bg-[#0D1117]"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDecisionDraft(null)}
                  className="rounded-md border border-[#E4E2DC] px-3.5 py-1.5 text-xs font-semibold text-[#5C636A] dark:border-[#273142] dark:text-[#93A1B3]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  data-testid="ops-confirm-decision-btn"
                  className={`rounded-md px-4 py-1.5 text-xs font-semibold text-white ${
                    decisionDraft.decision === 'approved'
                      ? 'bg-[#0E6B5E] hover:bg-[#0A5349]'
                      : 'bg-[#B4432C] hover:bg-[#933522]'
                  }`}
                >
                  {decisionDraft.decision === 'approved' ? 'Confirm Approval' : 'Confirm Rejection'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};
