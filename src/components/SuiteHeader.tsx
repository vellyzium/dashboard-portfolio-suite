import React from 'react';
import { BarChart3, Boxes, Moon, RotateCcw, Sun } from 'lucide-react';
import type { DemoId, ThemeMode } from '../types/portfolio';

interface SuiteHeaderProps {
  activeDemo: DemoId;
  theme: ThemeMode;
  onSelectDemo: (demo: DemoId) => void;
  onToggleTheme: () => void;
  onResetDemo: () => void;
}

export const SuiteHeader: React.FC<SuiteHeaderProps> = ({
  activeDemo,
  theme,
  onSelectDemo,
  onToggleTheme,
  onResetDemo,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-[#E4E2DC] bg-[#FFFFFF] dark:border-[#273142] dark:bg-[#151B24]">
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-3 sm:gap-5">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-[#1B4D89] font-mono text-xs font-bold tracking-tight text-white dark:bg-[#2563EB]"
            >
              PS
            </span>
            <div>
              <div className="text-sm font-bold tracking-tight text-[#14171A] dark:text-[#E6EDF3]">
                Portfolio Suite
              </div>
              <div className="font-mono text-[11px] text-[#5C636A] dark:text-[#93A1B3]">
                Interactive Demo Showcase
              </div>
            </div>
          </div>

          <nav
            aria-label="Portfolio demos"
            className="inline-flex items-center gap-1 rounded-md border border-[#E4E2DC] bg-[#F8F7F4] p-1 dark:border-[#273142] dark:bg-[#0D1117]"
          >
            <button
              type="button"
              onClick={() => onSelectDemo('saas')}
              aria-current={activeDemo === 'saas' ? 'page' : undefined}
              data-testid="demo-switch-saas"
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeDemo === 'saas'
                  ? 'bg-[#1B4D89] text-white dark:bg-[#2563EB]'
                  : 'text-[#5C636A] hover:text-[#14171A] dark:text-[#93A1B3] dark:hover:text-[#E6EDF3]'
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Ledgerline SaaS</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectDemo('ops')}
              aria-current={activeDemo === 'ops' ? 'page' : undefined}
              data-testid="demo-switch-ops"
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeDemo === 'ops'
                  ? 'bg-[#1B4D89] text-white dark:bg-[#2563EB]'
                  : 'text-[#5C636A] hover:text-[#14171A] dark:text-[#93A1B3] dark:hover:text-[#E6EDF3]'
              }`}
            >
              <Boxes className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Fielddock Ops</span>
            </button>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden items-center gap-1.5 rounded border border-[#E4E2DC] bg-[#F1EFE9] px-2.5 py-1 font-mono text-[11px] font-medium text-[#0E6B5E] sm:inline-flex dark:border-[#273142] dark:bg-[#1D2532] dark:text-[#2DD4BF]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#0E6B5E] dark:bg-[#2DD4BF]" aria-hidden="true" />
            <span>Sandbox Mode</span>
          </span>

          <button
            type="button"
            onClick={onResetDemo}
            data-testid="suite-reset-demo-btn"
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E4E2DC] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-semibold text-[#14171A] transition-colors hover:bg-[#F1EFE9] dark:border-[#273142] dark:bg-[#1D2532] dark:text-[#E6EDF3] dark:hover:bg-[#273142]"
            title="Reset all demo edits back to initial seed data"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Demo</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            data-testid="suite-theme-toggle-btn"
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E4E2DC] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-semibold text-[#14171A] transition-colors hover:bg-[#F1EFE9] dark:border-[#273142] dark:bg-[#1D2532] dark:text-[#E6EDF3] dark:hover:bg-[#273142]"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-3.5 w-3.5 text-[#FBBF24]" aria-hidden="true" />
                <span className="hidden sm:inline">Light</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 text-[#1B4D89]" aria-hidden="true" />
                <span className="hidden sm:inline">Dark</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
