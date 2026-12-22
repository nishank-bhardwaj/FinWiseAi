import { X } from 'lucide-react';
import type {
  AiDecisionAnalysis,
  ChatMessage,
  CurrencyCode,
  ExpenseItem,
  FinancialHealthMetrics,
  OptionComparison,
  SavedSimulation,
  ScenarioInput,
  UserProfile,
  WorkspaceTab,
} from '../types/finance';
import { AdvisorPanel } from './drawer/AdvisorPanel';
import { ComparePanel } from './drawer/ComparePanel';
import { ExpensesPanel } from './drawer/ExpensesPanel';
import { ProfilePanel } from './drawer/ProfilePanel';

interface WorkspaceDrawerProps {
  activeTab: WorkspaceTab | null;
  onSelectTab: (tab: WorkspaceTab | null) => void;
  profile: UserProfile;
  userEmail: string | null;
  totalIncomeFromSources?: number;
  expenses: ExpenseItem[];
  scenario: ScenarioInput;
  metrics: FinancialHealthMetrics;
  comparisons: OptionComparison[];
  savedSimulations: SavedSimulation[];
  analysis: AiDecisionAnalysis | null;
  isAnalyzing: boolean;
  analysisError: string | null;
  chatMessages: ChatMessage[];
  isChatting: boolean;
  chatError: string | null;
  onAddExpense: (item: Omit<ExpenseItem, 'id'>) => void;
  onToggleExpense: (id: string) => void;
  onDeleteExpense: (id: string) => void;
  onApplyScenario: (scenario: ScenarioInput) => void;
  onApplyAlternative: (patch: Partial<ScenarioInput>) => void;
  onRunAnalysis: () => void;
  onSendChat: (message: string) => void;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onSwitchCurrency: (currency: CurrencyCode) => void;
  onDeleteSimulation: (id: string) => void;
  onResetDefaults: () => void;
  onSignOut: () => void;
}

const TABS: Array<{ id: WorkspaceTab; label: string }> = [
  { id: 'expenses', label: 'Expenses' },
  { id: 'compare', label: 'Compare' },
  { id: 'advisor', label: 'AI Advisor' },
  { id: 'profile', label: 'Profile' },
];

export function WorkspaceDrawer({
  activeTab,
  onSelectTab,
  profile,
  userEmail,
  totalIncomeFromSources,
  expenses,
  scenario,
  metrics,
  comparisons,
  savedSimulations,
  analysis,
  isAnalyzing,
  analysisError,
  chatMessages,
  isChatting,
  chatError,
  onAddExpense,
  onToggleExpense,
  onDeleteExpense,
  onApplyScenario,
  onApplyAlternative,
  onRunAnalysis,
  onSendChat,
  onUpdateProfile,
  onSwitchCurrency,
  onDeleteSimulation,
  onResetDefaults,
  onSignOut,
}: WorkspaceDrawerProps) {
  if (!activeTab) return null;

  return (
    <aside
      aria-label="Financial Workspace Panel"
      className="fixed top-16 right-4 bottom-24 z-25 w-[min(430px,calc(100vw-2rem))] rounded-xl bg-[#0D1424]/96 border border-white/12 shadow-2xl flex flex-col overflow-hidden"
    >
      <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1 overflow-x-auto">
          {TABS.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onSelectTab(t.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer transition-colors ${
                  active ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => onSelectTab(null)}
          aria-label="Close workspace panel"
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/8 cursor-pointer transition-colors shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto finwise-scroll p-4">
        {activeTab === 'expenses' && (
          <ExpensesPanel
            expenses={expenses}
            currency={profile.currency}
            metrics={metrics}
            onAddExpense={onAddExpense}
            onToggleExpense={onToggleExpense}
            onDeleteExpense={onDeleteExpense}
          />
        )}

        {activeTab === 'compare' && (
          <ComparePanel
            comparisons={comparisons}
            currency={profile.currency}
            activeScenario={scenario}
            onApplyOption={onApplyScenario}
          />
        )}

        {activeTab === 'advisor' && (
          <AdvisorPanel
            scenario={scenario}
            analysis={analysis}
            isAnalyzing={isAnalyzing}
            analysisError={analysisError}
            onRunAnalysis={onRunAnalysis}
            onApplyAlternative={onApplyAlternative}
            chatMessages={chatMessages}
            isChatting={isChatting}
            chatError={chatError}
            onSendChat={onSendChat}
          />
        )}

        {activeTab === 'profile' && (
          <ProfilePanel
            profile={profile}
            userEmail={userEmail}
            totalIncomeFromSources={totalIncomeFromSources}
            savedSimulations={savedSimulations}
            onUpdateProfile={onUpdateProfile}
            onSwitchCurrency={onSwitchCurrency}
            onLoadSimulation={onApplyScenario}
            onDeleteSimulation={onDeleteSimulation}
            onResetDefaults={onResetDefaults}
            onSignOut={onSignOut}
          />
        )}
      </div>
    </aside>
  );
}
