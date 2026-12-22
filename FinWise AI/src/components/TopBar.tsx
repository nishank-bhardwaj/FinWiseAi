import { soundEngine } from '../audio/soundEngine';
import type { WorkspaceTab } from '../types/finance';

interface TopBarProps {
  activeTab: WorkspaceTab | null;
  onSelectTab: (tab: WorkspaceTab | null) => void;
  onRunAiAnalysis: () => void;
  isAnalyzing: boolean;
}

const NAV_ITEMS: Array<{ id: WorkspaceTab; label: string }> = [
  { id: 'expenses', label: 'Expenses & Subs' },
  { id: 'compare', label: 'Compare Options' },
  { id: 'advisor', label: 'AI Advisor' },
  { id: 'profile', label: 'Profile & History' },
];

export function TopBar({
  activeTab,
  onSelectTab,
  onRunAiAnalysis,
  isAnalyzing,
}: TopBarProps) {
  return (
    <header className="fixed top-0 inset-x-0 z-30 h-14 px-6 flex items-center justify-between gap-8 bg-[#090E1A]/90 border-b border-white/10">
      <button
        type="button"
        onClick={() => {
          soundEngine.playUiClick();
          onSelectTab(null);
        }}
        className="font-display text-lg font-semibold tracking-tight text-white whitespace-nowrap shrink-0 hover:text-emerald-300 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 rounded cursor-pointer"
      >
        FinWise AI
      </button>

      <nav aria-label="Primary Workspace" className="hidden md:flex items-center gap-6">
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                onSelectTab(isActive ? null : item.id);
              }}
              className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 cursor-pointer ${
                isActive
                  ? 'text-emerald-300 border-emerald-400'
                  : 'text-slate-300 border-transparent hover:text-white hover:border-slate-500'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={() => {
            soundEngine.playUiClick();
            onRunAiAnalysis();
          }}
          disabled={isAnalyzing}
          className="px-4 py-2 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
        >
          {isAnalyzing ? 'Analyzing...' : 'Analyze Decision'}
        </button>
      </div>
    </header>
  );
}
