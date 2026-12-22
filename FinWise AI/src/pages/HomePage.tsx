import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { useAuth } from '../auth/AuthContext';
import { AdvisorPanel } from '../components/drawer/AdvisorPanel';
import { ComparePanel } from '../components/drawer/ComparePanel';
import { ExpensesPanel } from '../components/drawer/ExpensesPanel';
import { ProfilePanel } from '../components/drawer/ProfilePanel';
import { FinancialDetailsForm } from '../components/home/FinancialDetailsForm';
import { SummaryCards } from '../components/SummaryCards';
import { useFinance } from '../context/FinanceContext';
import type { HomeTab } from '../types/finance';

const HOME_TABS: Array<{ id: HomeTab; label: string }> = [
  { id: 'details', label: 'Financial Details' },
  { id: 'expenses', label: 'Expenses & Subs' },
  { id: 'compare', label: 'Compare Options' },
  { id: 'advisor', label: 'AI Advisor' },
  { id: 'profile', label: 'Profile & History' },
];

export function HomePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const {
    profile,
    effectiveExpenses,
    totalIncomeFromSources,
    savedSimulations,
    scenario,
    baselineSimulation,
    simulation,
    analysis,
    isAnalyzing,
    analysisError,
    chatMessages,
    isChatting,
    chatError,
    addExpense,
    toggleExpense,
    deleteExpense,
    setScenario,
    updateScenario,
    runAiAnalysis,
    sendChat,
    updateProfile,
    switchCurrency,
    deleteSimulation,
    resetDefaults,
  } = useFinance();

  const [activeTab, setActiveTab] = useState<HomeTab>('details');

  const handleAnalyzeDecision = () => {
    soundEngine.playUiClick();
    setActiveTab('advisor');
    void runAiAnalysis();
  };

  const handleSignOut = () => {
    void logout().then(() => {
      navigate('/login', { replace: true });
    });
  };

  return (
    <main className="min-h-screen w-full bg-[#090E1A] text-slate-100 pt-20 pb-14 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Page Heading */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white">
              Personal Financial Dashboard
            </h1>
            <p className="text-sm text-slate-400">
              Welcome, <span className="text-slate-200">{profile.name || user?.displayName}</span>.
              Update your baseline here — your 3D Visual page stays automatically in sync.
            </p>
          </div>

          <button
            type="button"
            onClick={handleAnalyzeDecision}
            disabled={isAnalyzing}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isAnalyzing ? 'Analyzing...' : 'Analyze Decision'}</span>
          </button>
        </div>

        {/* Top 4 Live Summary Cards (calculated from user's entered baseline data) */}
        <SummaryCards metrics={baselineSimulation.metrics} currency={profile.currency} />

        {/* Section Tabs (preserves all existing workspace modules inside Home) */}
        <div className="border-b border-white/10 overflow-x-auto">
          <nav
            aria-label="Dashboard sections"
            className="flex items-center gap-1.5 min-w-max pb-px"
          >
            {HOME_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setActiveTab(tab.id);
                  }}
                  className={`px-3.5 py-2.5 text-xs sm:text-sm font-medium border-b-2 whitespace-nowrap transition-colors cursor-pointer ${
                    isActive
                      ? 'text-emerald-300 border-emerald-400'
                      : 'text-slate-400 border-transparent hover:text-slate-100 hover:border-slate-600'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Tab Content */}
        <div>
          {activeTab === 'details' && <FinancialDetailsForm />}

          {activeTab === 'expenses' && (
            <div className="rounded-xl bg-[#0D1424] border border-white/10 p-4 sm:p-6 max-w-3xl">
              <ExpensesPanel
                expenses={effectiveExpenses.filter((e) => !e.id.startsWith('loan-emi-'))}
                currency={profile.currency}
                metrics={baselineSimulation.metrics}
                onAddExpense={addExpense}
                onToggleExpense={toggleExpense}
                onDeleteExpense={deleteExpense}
              />
            </div>
          )}

          {activeTab === 'compare' && (
            <div className="rounded-xl bg-[#0D1424] border border-white/10 p-4 sm:p-6 max-w-4xl space-y-4">
              <ComparePanel
                comparisons={simulation.comparisons}
                currency={profile.currency}
                activeScenario={scenario}
                onApplyOption={(next) => {
                  setScenario(next);
                  navigate('/visual');
                }}
              />
            </div>
          )}

          {activeTab === 'advisor' && (
            <div className="rounded-xl bg-[#0D1424] border border-white/10 p-4 sm:p-6 max-w-4xl">
              <AdvisorPanel
                scenario={scenario}
                analysis={analysis}
                isAnalyzing={isAnalyzing}
                analysisError={analysisError}
                onRunAnalysis={() => void runAiAnalysis()}
                onApplyAlternative={(patch) => {
                  updateScenario(patch);
                  navigate('/visual');
                }}
                chatMessages={chatMessages}
                isChatting={isChatting}
                chatError={chatError}
                onSendChat={(text) => void sendChat(text)}
              />
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="rounded-xl bg-[#0D1424] border border-white/10 p-4 sm:p-6 max-w-3xl">
              <ProfilePanel
                profile={profile}
                userEmail={user?.email ?? null}
                totalIncomeFromSources={totalIncomeFromSources}
                savedSimulations={savedSimulations}
                onUpdateProfile={updateProfile}
                onSwitchCurrency={switchCurrency}
                onLoadSimulation={(next) => {
                  setScenario(next);
                  navigate('/visual');
                }}
                onDeleteSimulation={deleteSimulation}
                onResetDefaults={resetDefaults}
                onSignOut={handleSignOut}
              />
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
