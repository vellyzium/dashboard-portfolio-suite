import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import type { SaasAccount } from '../../types/portfolio';
import { SEGMENT_LABELS } from '../../data/saasSeedData';
import { formatPercent, formatUsd } from '../../utils/formatters';

interface AccountDetailDrawerProps {
  account: SaasAccount | null;
  onClose: () => void;
}

export const AccountDetailDrawer: React.FC<AccountDetailDrawerProps> = ({
  account,
  onClose,
}) => {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!account) return;
    closeBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [account, onClose]);

  if (!account) return null;

  const deltaMrr = account.mrr - account.priorMrr;
  const deltaPct =
    account.priorMrr > 0 ? (deltaMrr / account.priorMrr) * 100 : 0;
  const seatPct =
    account.seatLimit > 0
      ? Math.min(100, Math.round((account.seatsUsed / account.seatLimit) * 100))
      : 0;
  const maxHistMrr = Math.max(
    1,
    ...account.monthlyHistory.map((pt) => pt.mrr),
  );

  return (
    <div
      className="fixed inset-0 z-50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="saas-account-drawer-title"
      data-testid="saas-account-drawer"
    >
      <div
        className="fixed inset-0 bg-[#0D1117]/55"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="fixed inset-y-0 right-0 flex max-w-full pl-10">
        <div className="flex w-screen max-w-md flex-col border-l border-[#E4E2DC] bg-[#FFFFFF] text-[#14171A] shadow-xl dark:border-[#273142] dark:bg-[#151B24] dark:text-[#E6EDF3]">
          <div className="flex items-start justify-between gap-4 border-b border-[#E4E2DC] px-5 py-4 dark:border-[#273142]">
            <div className="min-w-0">
              <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5C636A] dark:text-[#93A1B3]">
                {SEGMENT_LABELS[account.segment]} · Owner: {account.owner}
              </div>
              <h2
                id="saas-account-drawer-title"
                className="mt-1 truncate text-lg font-bold tracking-tight"
              >
                {account.name}
              </h2>
            </div>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              aria-label="Close account detail drawer"
              data-testid="close-account-drawer-btn"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#E4E2DC] bg-[#F8F7F4] text-[#5C636A] hover:text-[#14171A] dark:border-[#273142] dark:bg-[#0D1117] dark:text-[#93A1B3] dark:hover:text-[#E6EDF3]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
            <div className="grid grid-cols-2 gap-3 tabular-nums">
              <div className="rounded-lg border border-[#E4E2DC] bg-[#F8F7F4] p-3.5 dark:border-[#273142] dark:bg-[#0D1117]">
                <div className="text-xs text-[#5C636A] dark:text-[#93A1B3]">
                  Current MRR
                </div>
                <div className="mt-1 font-mono text-lg font-bold text-[#0E6B5E] dark:text-[#2DD4BF]">
                  {formatUsd(account.mrr)}
                </div>
                <div
                  className={`mt-1 font-mono text-[11px] font-semibold ${
                    deltaMrr > 0
                      ? 'text-[#0E6B5E] dark:text-[#2DD4BF]'
                      : deltaMrr < 0
                        ? 'text-[#B4432C] dark:text-[#F87171]'
                        : 'text-[#5C636A] dark:text-[#93A1B3]'
                  }`}
                >
                  {deltaMrr > 0
                    ? `▲ +${formatUsd(deltaMrr)} (+${deltaPct.toFixed(1)}%)`
                    : deltaMrr < 0
                      ? `▼ ${formatUsd(deltaMrr)} (${deltaPct.toFixed(1)}%)`
                      : 'Flat vs prior month'}
                </div>
              </div>

              <div className="rounded-lg border border-[#E4E2DC] bg-[#F8F7F4] p-3.5 dark:border-[#273142] dark:bg-[#0D1117]">
                <div className="text-xs text-[#5C636A] dark:text-[#93A1B3]">
                  Health Score
                </div>
                <div className="mt-1 font-mono text-lg font-bold">
                  {account.healthScore} / 100
                </div>
                <div className="mt-1 font-mono text-[11px] text-[#5C636A] dark:text-[#93A1B3]">
                  Renewal: {account.renewalDate}
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-[#E4E2DC] p-4 dark:border-[#273142]">
              <div className="flex items-baseline justify-between text-xs">
                <span className="font-semibold">Seat Utilization</span>
                <span className="font-mono font-semibold tabular-nums">
                  {account.seatsUsed} / {account.seatLimit} seats ({formatPercent(seatPct, 0)})
                </span>
              </div>
              <div
                className="mt-2 h-2 w-full overflow-hidden rounded-sm bg-[#F1EFE9] dark:bg-[#0D1117]"
                aria-hidden="true"
              >
                <div
                  className="h-full rounded-sm bg-[#1B4D89] dark:bg-[#60A5FA]"
                  style={{ width: `${seatPct}%` }}
                />
              </div>
            </div>

            <div className="rounded-lg border border-[#E4E2DC] p-4 dark:border-[#273142]">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#5C636A] dark:text-[#93A1B3]">
                6-Month MRR History (Zero Baseline)
              </h3>
              <div className="mt-3 space-y-2 tabular-nums">
                {account.monthlyHistory.map((pt) => (
                  <div key={pt.label} className="flex items-center gap-3 text-xs">
                    <span className="w-8 font-mono text-[#5C636A] dark:text-[#93A1B3]">
                      {pt.label}
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-sm bg-[#F1EFE9] dark:bg-[#0D1117]">
                      <div
                        className="h-full rounded-sm bg-[#1B4D89] dark:bg-[#60A5FA]"
                        style={{ width: `${Math.round((pt.mrr / maxHistMrr) * 100)}%` }}
                      />
                    </div>
                    <span className="w-16 text-right font-mono font-semibold">
                      {formatUsd(pt.mrr)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-[#E4E2DC] bg-[#F8F7F4] p-4 dark:border-[#273142] dark:bg-[#0D1117]">
              <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#1B4D89] dark:text-[#60A5FA]">
                Recommended Next Action
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-[#14171A] dark:text-[#E6EDF3]">
                {account.nextAction}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
