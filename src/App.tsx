import React, { useEffect, useState } from 'react';
import { SuiteHeader } from './components/SuiteHeader';
import { OpsPortal } from './components/ops/OpsPortal';
import { SaasDashboard } from './components/saas/SaasDashboard';
import type { DemoId, ThemeMode } from './types/portfolio';

const LS_THEME_KEY = 'portfolio_suite_theme_v1';

function readInitialDemo(): DemoId {
  if (typeof window === 'undefined') return 'saas';
  const param = new URLSearchParams(window.location.search).get('demo');
  return param === 'ops' ? 'ops' : 'saas';
}

function readInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  try {
    const raw = localStorage.getItem(LS_THEME_KEY);
    return raw === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export const App: React.FC = () => {
  const [activeDemo, setActiveDemo] = useState<DemoId>(readInitialDemo);
  const [theme, setTheme] = useState<ThemeMode>(readInitialTheme);
  const [resetSignal, setResetSignal] = useState(0);
  const [resetBanner, setResetBanner] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    }
    try {
      localStorage.setItem(LS_THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const handleSelectDemo = (nextDemo: DemoId) => {
    setActiveDemo(nextDemo);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('demo', nextDemo);
      window.history.replaceState({}, '', url.toString());
    } catch {
      // ignore
    }
  };

  const handleResetDemo = () => {
    setResetSignal((n) => n + 1);
    setResetBanner('Demo sandbox data reset to initial seed state.');
    window.setTimeout(() => setResetBanner(null), 3200);
  };

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#14171A] dark:bg-[#0D1117] dark:text-[#E6EDF3]">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <SuiteHeader
        activeDemo={activeDemo}
        theme={theme}
        onSelectDemo={handleSelectDemo}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onResetDemo={handleResetDemo}
      />

      {resetBanner && (
        <div
          role="status"
          className="mx-auto mt-3 max-w-[1400px] px-4 sm:px-6 lg:px-8"
        >
          <div className="rounded-md border border-[#1B4D89]/30 bg-[#1B4D89]/10 px-4 py-2 text-xs font-semibold text-[#1B4D89] dark:border-[#60A5FA]/30 dark:bg-[#60A5FA]/10 dark:text-[#60A5FA]">
            {resetBanner}
          </div>
        </div>
      )}

      <main id="main-content">
        {activeDemo === 'saas' ? (
          <SaasDashboard key={`saas-${resetSignal}`} />
        ) : (
          <OpsPortal resetSignal={resetSignal} />
        )}
      </main>
    </div>
  );
};

export default App;
